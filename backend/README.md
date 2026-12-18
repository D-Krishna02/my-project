# FSD-05: Access Request Management Portal — Backend

REST API backend for the **Access Request Management Portal**, built with **Java 21**, **Spring Boot 4.1.3**, **Spring Security**, and **MongoDB**.

## Live Deployments

- **Backend API (Render):** https://my-project-h4iv.onrender.com
- **Health Check:** https://my-project-h4iv.onrender.com/api/health
- **Swagger UI:** https://my-project-h4iv.onrender.com/swagger-ui.html
- **OpenAPI Docs:** https://my-project-h4iv.onrender.com/v3/api-docs
- **Frontend (Vercel):** https://my-project-vert-ten-89.vercel.app
- **GitHub (Backend Folder):** https://github.com/D-Krishna02/my-project/tree/main/backend

*(Note: `/` is protected by Spring Security and returns `401` when unauthenticated; use `/api/health` to verify the running service.)*

## Tech Stack

- **Language & Framework:** Java 21, Spring Boot 4.1.3, Maven
- **Database:** MongoDB (`access_portal_db`)
- **Security:** Spring Security, JWT in an `HttpOnly` cookie (`accessToken`), CSRF protection (`XSRF-TOKEN` cookie + `X-XSRF-TOKEN` header), configurable CORS
- **API Documentation:** SpringDoc OpenAPI / Swagger UI
- **Deployment:** Docker on Render

## API Endpoints (13 Total)

| Method | Endpoint | Access / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns service status and MongoDB connectivity (`status`, `database`, `databaseName`). |
| `GET` | `/api/auth/csrf` | Public | Issues and returns the CSRF token (`headerName`, `token`) for state-changing requests. |
| `POST` | `/api/auth/register` | Public | Registers a new user account with the `REQUESTER` role. |
| `POST` | `/api/auth/login` | Public | Authenticates a user and sets the `HttpOnly` JWT `accessToken` cookie. |
| `POST` | `/api/auth/logout` | Public / Authenticated | Clears the `accessToken` cookie and logs the user out. |
| `GET` | `/api/users/me` | Authenticated | Returns the profile of the currently authenticated user. |
| `POST` | `/api/requests` | `REQUESTER` | Submits a new access request (`resourceName`, `accessLevel`, `justification`). |
| `GET` | `/api/requests/my` | `REQUESTER` | Lists all access requests submitted by the logged-in requester. |
| `GET` | `/api/requests` | `APPROVER` | Lists all access requests (supports optional `?status=PENDING|APPROVED|REJECTED`). |
| `GET` | `/api/requests/stats` | `APPROVER` | Returns request counts grouped by status (`PENDING`, `APPROVED`, `REJECTED`, `TOTAL`). |
| `GET` | `/api/requests/{id}` | Authenticated | Retrieves a single access request by ID (requesters can only view their own). |
| `PATCH` | `/api/requests/{id}/approve` | `APPROVER` | Approves a `PENDING` access request (optional `comment`). |
| `PATCH` | `/api/requests/{id}/reject` | `APPROVER` | Rejects a `PENDING` access request (required non-blank `comment`). |

## Authentication & Business Rules

- **Roles:** `REQUESTER` (created via public registration) and `APPROVER` (seeded at startup via `APPROVER_EMAIL`, `APPROVER_PASSWORD`, and `APPROVER_NAME`).
- **Access Levels:** `READ`, `WRITE`, `ADMIN`.
- **Request Statuses:** `PENDING`, `APPROVED`, `REJECTED`.
- **CSRF Header:** All `POST`, `PUT`, `PATCH`, and `DELETE` requests require the `X-XSRF-TOKEN` header obtained from `GET /api/auth/csrf` (or the `XSRF-TOKEN` cookie).
- **Single Pending Request:** A requester can have only one `PENDING` request at a time; attempting to submit another returns `409 Conflict`.
- **Finalized Decisions:** Only `PENDING` requests can be approved or rejected; attempting to approve or reject an already `APPROVED` or `REJECTED` request returns `409 Conflict`.

## Environment Variables

Configure these values in your `.env` file (local) or Render Environment Variables (production):

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string (Atlas or local). |
| `JWT_SECRET` | Yes | Secret signing key for JWT tokens (32+ characters). |
| `APPROVER_EMAIL` | Yes | Email for the seeded `APPROVER` account. |
| `APPROVER_PASSWORD` | Yes | Password for the seeded `APPROVER` account (minimum 8 characters). |
| `APPROVER_NAME` | No | Display name for the seeded approver (defaults to `Approver`). |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated allowed frontend origin(s), e.g., `https://my-project-vert-ten-89.vercel.app`. |
| `COOKIE_SECURE` | No | Set to `true` in HTTPS production (`false` for local HTTP). |
| `COOKIE_SAME_SITE` | No | `Lax` (default) or `None` for cross-site cookies over HTTPS. |
| `PORT` | No | Server port (Render sets this automatically). |

## Run Locally

```bash
cd backend
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Once running, open `http://localhost:8080/api/health` to verify status and `http://localhost:8080/swagger-ui.html` to explore the API.

## Docker Build

```bash
docker build -t access-portal-backend .
docker run -p 8080:8080 --env-file .env access-portal-backend
```
