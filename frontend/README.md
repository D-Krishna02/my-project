# Access Request Management Portal — Frontend (React + Vite)

React frontend for the **Access Request Management Portal** Spring Boot + MongoDB backend, following the modular Vite + React Router + Axios architecture.

## Project Structure

```text
src/
  api/
    client.js        # Axios instance (withCredentials, XSRF-TOKEN/X-XSRF-TOKEN CSRF handling, ApiError)
    endpoints.js     # All backend API calls (/auth, /users/me, /requests, /health)
  auth/
    AuthContext.jsx  # Session state via HttpOnly cookie + GET /api/users/me
    RequireAuth.jsx  # Route guard with role check (REQUESTER / APPROVER)
  components/
    Badges.jsx       # StatusBadge & AccessLevelBadge
    Field.jsx        # Label + input + validation error display
    Layout.jsx       # Sticky topbar navigation tailored to REQUESTER vs APPROVER
    Modal.jsx        # Accessible modal dialog for approve/reject actions
    Pagination.jsx   # List pagination controls
    Spinner.jsx      # Loading indicator
    Toast.jsx        # Toast notifications
  pages/
    LoginPage.jsx
    RegisterPage.jsx
    DashboardPage.jsx
    RequestListPage.jsx
    RequestFormPage.jsx
    RequestDetailPage.jsx
    NotFoundPage.jsx
  utils/
    format.js        # Enum constants & date formatting
  App.jsx
  main.jsx
  styles.css
```

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure the backend URL in `.env` (already pre-configured for Render):
   ```env
   VITE_API_TARGET=https://my-project-h4iv.onrender.com
   ```
   *(Switch to `http://localhost:8080` if running the Spring Boot backend locally.)*
3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`. Vite proxies `/api/*` to `VITE_API_TARGET`, keeping requests same-origin so `HttpOnly` JWT cookies and `XSRF-TOKEN` work seamlessly without CORS changes.

## Deploy (Vercel / Netlify / Render Static Site)

- **Vercel**: `vercel.json` is included and proxies `/api/*` to `https://my-project-h4iv.onrender.com/api/*` while rewriting SPA routes to `/index.html`.
- **Netlify / Render Static Site**: `public/_redirects` is included with the same `/api/*` proxy rule and SPA fallback.
- If your Render backend URL is different, update the URL in `.env`, `vite.config.js`, `vercel.json`, and `public/_redirects`.
