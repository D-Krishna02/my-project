import axios from 'axios';

/**
 * Single Axios instance for the whole app.
 *  - withCredentials: sends the HttpOnly accessToken cookie and XSRF-TOKEN cookie automatically
 *  - CSRF: reads XSRF-TOKEN cookie (or fetches GET /api/auth/csrf) and attaches X-XSRF-TOKEN on mutations
 *  - success: unwraps the backend ApiResponse envelope { success, message, data, timestamp }
 *  - error: turns every failure into an ApiError matching GlobalExceptionHandler's ApiErrorResponse
 */
export class ApiError extends Error {
  constructor(message, status, errors, path) {
    super(message);
    this.status = status;
    this.errors = errors || {};
    this.path = path || '';
  }

  /** Returns { fieldName: "Validation message", ... } for inline form errors. */
  fieldErrors() {
    if (Array.isArray(this.errors)) {
      return Object.fromEntries(this.errors.map((e) => [e.field, e.message]));
    }
    return this.errors && typeof this.errors === 'object' ? { ...this.errors } : {};
  }

  hasFieldErrors() {
    return Object.keys(this.fieldErrors()).length > 0;
  }
}

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

let cachedCsrfToken = null;
let csrfPromise = null;

function readCookie(name) {
  const prefix = `${name}=`;
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

export async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh) {
    const fromCookie = readCookie('XSRF-TOKEN');
    if (fromCookie) {
      cachedCsrfToken = fromCookie;
      return fromCookie;
    }
    if (cachedCsrfToken) return cachedCsrfToken;
  }
  if (!csrfPromise) {
    csrfPromise = axios
      .get('/api/auth/csrf', { withCredentials: true })
      .then((res) => {
        cachedCsrfToken = res.data?.token || readCookie('XSRF-TOKEN');
        return cachedCsrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

let onSessionExpired = () => {};
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers['X-XSRF-TOKEN'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const config = error.config;
    const body = error.response?.data;
    const status = error.response?.status ?? 0;

    // If the CSRF token was stale or missing on a mutation, refresh it once and retry automatically.
    if (
      status === 403 &&
      config &&
      !config._csrfRetried &&
      typeof body?.message === 'string' &&
      body.message.toLowerCase().includes('csrf')
    ) {
      config._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      if (freshToken) {
        config.headers = config.headers || {};
        config.headers['X-XSRF-TOKEN'] = freshToken;
      }
      return api.request(config);
    }

    const apiError =
      body?.success === false
        ? new ApiError(body.message, status, body.errors, body.path)
        : new ApiError(
            status === 0
              ? 'Cannot reach the server. If deployed on Render free tier, it may be waking up — please retry in a few seconds.'
              : 'Unexpected error',
            status,
            {},
            '',
          );

    const url = config?.url || '';
    const isAuthOrBootCall = url.startsWith('/auth/') || url === '/users/me' || url === '/health';
    if (status === 401 && !isAuthOrBootCall) {
      onSessionExpired(apiError.message);
    }
    return Promise.reject(apiError);
  },
);

export default api;
