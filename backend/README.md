# FSD-05: Access Request Management Portal — Backend

REST API for managing employee/user access requests with role-based access control (`REQUESTER` and `APPROVER`), built with **Spring Boot 4.1.3**, **Java 21**, **MongoDB**, and **JWT + CSRF** cookie security.

## Live Deployment

- **Base URL:** https://access-portal-backend.onrender.com
- **Health Check:** https://access-portal-backend.onrender.com/api/health
- **Swagger UI:** https://access-portal-backend.onrender.com/swagger-ui/index.html

## Tech Stack

- **Java:** 21
- **Framework:** Spring Boot 4.1.3 (`spring-boot-starter-webmvc`)
- **Database:** MongoDB / MongoDB Atlas (`spring-boot-starter-data-mongodb`)
- **Security:** Spring Security, BCrypt, JWT (`jjwt` 0.13.0) in `HttpOnly` cookie, CSRF (`XSRF-TOKEN` / `X-XSRF-TOKEN`)
- **Validation:** Jakarta Bean Validation (`spring-boot-starter-validation`)
- **API Docs:** SpringDoc OpenAPI / Swagger UI (`3.3.0`)
- **Deployment:** Docker (multi-stage Eclipse Temurin 21 build) on Render

## Authentication & CSRF

- **JWT Cookie:** `POST /api/auth/login` sets the JWT inside an `HttpOnly`, `SameSite=Lax` cookie named `accessToken` (never returned in the JSON body). The user and role are loaded from MongoDB on every request.
- **CSRF Protection:** Enabled for state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
  1. Call `GET /api/auth/csrf` to receive the readable `XSRF-TOKEN` cookie (and `{ "headerName": "X-XSRF-TOKEN", "token": "..." }`).
  2. Send that token value in the `X-XSRF-TOKEN` header on every `POST`/`PATCH` call.
  3. Swagger UI handles this automatically (`springdoc.swagger-ui.csrf.enabled=true`).
- **Roles:**
  - `REQUESTER` — assigned automatically on public registration (`POST /api/auth/register`).
  - `APPROVER` — seeded on startup from `APPROVER_EMAIL` and `APPROVER_PASSWORD` (no credentials are hardcoded).

## API Endpoints (13)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns app status, MongoDB status (`UP`/`DOWN`), and database name |
| `GET` | `/api/auth/csrf` | Public | Sets `XSRF-TOKEN` cookie and returns `{ headerName, token }` |
| `POST` | `/api/auth/register` | Public (+ CSRF) | Registers a new `REQUESTER` account (`201 Created`) |
| `POST` | `/api/auth/login` | Public (+ CSRF) | Authenticates user and sets `HttpOnly` `accessToken` cookie |
| `POST` | `/api/auth/logout` | Public (+ CSRF) | Clears the `accessToken` cookie (`Max-Age=0`) |
| `GET` | `/api/users/me` | Authenticated | Returns the currently logged-in user's profile (no password hash) |
| `POST` | `/api/requests` | `REQUESTER` (+ CSRF) | Submits a new access request (`201 Created`, `409` if already `PENDING`) |
| `GET` | `/api/requests/my` | `REQUESTER` | Lists the logged-in requester's own access requests |
| `GET` | `/api/requests` | `APPROVER` | Lists all access requests (optional `?status=PENDING\|APPROVED\|REJECTED`) |
| `GET` | `/api/requests/stats` | `APPROVER` | Returns request counts grouped by status |
| `GET` | `/api/requests/{id}` | Authenticated | Returns a single request (`REQUESTER` can view only their own; `403` otherwise) |
| `PATCH` | `/api/requests/{id}/approve` | `APPROVER` (+ CSRF) | Approves a `PENDING` request (optional `{ "comment": "..." }`) |
| `PATCH` | `/api/requests/{id}/reject` | `APPROVER` (+ CSRF) | Rejects a `PENDING` request (requires `{ "comment": "reason" }`) |

## Request & Response Examples

### Standard Success Envelope
```json
{
  "success": true,
  "message": "Access request submitted",
  "data": { ... },
  "timestamp": "2026-12-18T13:30:00Z"
}
```

### Standard Error Envelope
```json
{
  "success": false,
  "message": "Authentication required: please log in",
  "status": 401,
  "path": "/api/users/me",
  "timestamp": "2026-12-18T13:30:00Z",
  "errors": {}
}
```

### Key Request Bodies

- **`POST /api/auth/register`**
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "password123"
  }
  ```
  *(Password must be 8–100 characters; `role` is ignored/assigned server-side as `REQUESTER`.)*

- **`POST /api/auth/login`**
  ```json
  {
    "email": "jane@example.com",
    "password": "password123"
  }
  ```

- **`POST /api/requests`**
  ```json
  {
    "resourceName": "Production Logs",
    "accessLevel": "READ",
    "justification": "Need temporary read access to debug deployment issue."
  }
  ```
  *(`accessLevel`: `READ`, `WRITE`, or `ADMIN`; `resourceName`: max 100 chars; `justification`: 10–500 chars.)*

- **`PATCH /api/requests/{id}/approve`** *(comment optional)* / **`PATCH /api/requests/{id}/reject`** *(comment required)*
  ```json
  {
    "comment": "Approved for sprint debugging."
  }
  ```
  *(`comment`: max 500 chars.)*

### Key Business Rules
- One `PENDING` request per requester at a time (enforced by a MongoDB partial unique index; returns `409 Conflict`).
- Only `PENDING` requests can be approved or rejected (otherwise returns `409 Conflict`).
- Requesters can only view their own requests (`403 Forbidden` for another user's request).

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Yes | — | MongoDB connection URI including database name (e.g. `.../access_portal_db?...`) |
| `JWT_SECRET` | Yes (prod) | Dev-only key | Base64 secret decoding to at least 32 bytes (`openssl rand -base64 48`) |
| `JWT_EXPIRATION_MS` | No | `3600000` | JWT expiration time in milliseconds (1 hour) |
| `COOKIE_SECURE` | No | `false` | Set to `true` in production (HTTPS) |
| `APPROVER_EMAIL` | For approver | *(empty)* | Email for the startup-seeded `APPROVER` account |
| `APPROVER_PASSWORD` | For approver | *(empty)* | Password (min 8 chars) for the seeded `APPROVER` account |
| `APPROVER_NAME` | No | `Approver` | Display name for the seeded `APPROVER` account |
| `PORT` | No | `8080` | Server port (set automatically by Render) |

## Running Locally

1. Set `MONGODB_URI` (and optionally `APPROVER_EMAIL` / `APPROVER_PASSWORD`).
2. Start the server:
   ```bash
   mvn spring-boot:run
   ```
3. Open Swagger UI at `http://localhost:8080/swagger-ui/index.html`.
4. Run unit tests:
   ```bash
   mvn test
   ```

## Docker / Render Deployment

```bash
docker build -t accessportal-backend .
docker run -p 8080:8080 \
  -e MONGODB_URI="<your-mongodb-uri>" \
  -e JWT_SECRET="<base64-secret>" \
  -e COOKIE_SECURE=true \
  -e APPROVER_EMAIL="approver@example.com" \
  -e APPROVER_PASSWORD="<min-8-chars>" \
  accessportal-backend
```
