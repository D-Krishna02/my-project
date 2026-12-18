import api, { ensureCsrfToken } from './client.js';

/** Every backend call in one place. Each returns the ApiResponse envelope: use .data for the payload. */

export const auth = {
  csrf: () => ensureCsrfToken(),
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (body) => api.post('/auth/register', body),
  logout: () => api.post('/auth/logout'),
};

export const users = {
  me: () => api.get('/users/me'),
};

export const requests = {
  my: () => api.get('/requests/my'),
  all: (status) => api.get('/requests', { params: status ? { status } : undefined }),
  stats: () => api.get('/requests/stats'),
  get: (id) => api.get(`/requests/${id}`),
  create: (body) => api.post('/requests', body),
  approve: (id, comment) => api.patch(`/requests/${id}/approve`, comment ? { comment } : {}),
  reject: (id, comment) => api.patch(`/requests/${id}/reject`, { comment }),
};

export const health = {
  check: () => api.get('/health'),
};
