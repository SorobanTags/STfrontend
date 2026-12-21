# Backend API integration guide

This guide explains how the frontend talks to the SorobanLard backend: where the base URL comes from, how requests are authenticated and retried, what response shapes to expect, and which endpoints the frontend calls. It describes the frontend's side of the contract. The backend's own documentation is the source of truth for validation rules and error payloads.

For environment setup, see the [deployment guide](deployment.md). For wallet and contract configuration, see [stellar-integration.md](stellar-integration.md).

## Base URL

All requests use `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:3000/api/v1`.

- Browser requests use the axios client in `src/lib/api/client.ts`.
- Server-side reads (metadata and the sitemap) use `fetch` in `src/lib/api/server.ts`.

Both read the same variable. It is inlined at build time, so changing it requires a rebuild. In production it must be HTTPS, and its origin must be allowed by `connect-src` in the Content Security Policy (see [Content Security Policy](deployment.md#content-security-policy)).

## Client

`apiClient` is an axios instance with:

- `Content-Type: application/json` by default. File uploads override it with `multipart/form-data`.
- A 20-second timeout.
- A request interceptor that adds `Authorization: Bearer <token>` when a token is stored.

Use the typed wrappers in `src/lib/api/services.ts` (`coursesApi`, `enrollmentsApi`, `usersApi`, and so on) rather than calling `apiClient` directly. Each wrapper returns the payload from `response.data.data`, not the envelope.

## Authentication

Login endpoints return an `accessToken` (a JWT).

1. **Wallet login.** Call `GET /auth/nonce?address=<stellar address>`. Sign the nonce with the Freighter wallet, then call `POST /auth/login` with `stellarAddress`, `signedNonce`, `signature`, and an optional `role` (`STUDENT` or `INSTRUCTOR`).
2. **Email login.** Call `POST /auth/email/login` with `email` and `password`.

After login the frontend stores the token in `localStorage` under `sorobanlard_token`, and the wallet address under `sorobanlard_address`.

The `src/middleware.ts` route guard checks a cookie named `sorobanlard_token`, not the `localStorage` value. Confirm that the login flow sets the cookie too, or server-side redirects on `/dashboard` will not work as expected.

### 401 responses

The response interceptor removes `sorobanlard_token` and redirects the browser to `/login` on any `401`. It does not retry.

## Envelope and pagination

Successful responses use this envelope:

```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

Paginated endpoints put a list and its metadata inside `data`:

```json
{
  "success": true,
  "data": {
    "data": [],
    "meta": { "total": 0, "page": 1, "limit": 20, "totalPages": 0 }
  },
  "timestamp": "..."
}
```

Pagination uses the `page` and `limit` query parameters. The sitemap reads pages until `meta.totalPages` is reached.

## Errors and retries

The interceptor retries a failed request up to three times, with exponential backoff (1 s, 2 s, 4 s). Each retry sends an `X-Retry-Count` header. It retries only these cases:

| Case | Retried |
|---|---|
| No response (network error or timeout) | Yes |
| `429 Too Many Requests` | Yes |
| `503 Service Unavailable` | Yes |
| `400`, `401`, `403`, `404` | No |
| Any other status | No |

After retries are exhausted, the caller receives the axios error. Read the message from `err.response?.data` in the component. The frontend does not assume a particular error body shape.

## Endpoints used by the frontend

Paths are relative to `NEXT_PUBLIC_API_URL`. The frontend sends the bearer token whenever one is stored. Which endpoints require it is decided by the backend. The notes column records only what the frontend code shows.

**Auth**

| Method | Path | Notes |
|---|---|---|
| GET | `/auth/nonce?address=` | Nonce for wallet login |
| POST | `/auth/login` | Wallet login. Body: `stellarAddress`, `signedNonce`, `signature`, optional `role` |
| POST | `/auth/email/login` | Email login. Body: `email`, `password` |

**Courses and categories**

| Method | Path | Notes |
|---|---|---|
| GET | `/courses` | Paginated. Used by the sitemap |
| GET | `/courses/categories` | Returns `{ name, count }[]` |
| GET | `/courses/:id` | Also used for course page metadata |
| GET | `/courses/admin/pending` | Paginated |
| POST | `/courses` | |
| PATCH | `/courses/:id` | |
| DELETE | `/courses/:id` | |
| POST | `/courses/:id/submit` | |
| POST | `/courses/:id/approve` | |

**Enrollments, lessons, and progress**

| Method | Path | Notes |
|---|---|---|
| POST | `/enrollments` | |
| GET | `/enrollments/my` | Paginated |
| GET | `/enrollments/:courseId` | |
| GET | `/enrollments/:courseId/check` | Returns a boolean |
| POST | `/lessons` | |
| POST | `/lessons/modules` | Body includes `courseId` |
| POST | `/lessons/:lessonId/complete` | Body includes `enrollmentId` |
| PATCH | `/lessons/:lessonId/progress` | Body includes `enrollmentId` |

**Assignments**

| Method | Path | Notes |
|---|---|---|
| GET | `/assignments/lesson/:lessonId` | |
| POST | `/assignments/:assignmentId/submit` | |
| POST | `/assignments/submissions/:submissionId/review` | |
| GET | `/assignments/instructor/pending` | |

**Certificates**

| Method | Path | Notes |
|---|---|---|
| GET | `/certificates/my/all` | |
| GET | `/certificates/:id` | |
| GET | `/certificates/verify/:id` | Verification |

**Announcements and notifications**

| Method | Path | Notes |
|---|---|---|
| GET | `/announcements` | Paginated |
| POST | `/announcements` | |
| PATCH | `/announcements/:id` | |
| DELETE | `/announcements/:id` | |
| GET | `/notifications` | Paginated |
| PATCH | `/notifications/:id/read` | |
| PATCH | `/notifications/read-all` | |

**Users and instructor tools**

| Method | Path | Notes |
|---|---|---|
| GET | `/users/me` | |
| PATCH | `/users/me` | |
| DELETE | `/users/me` | Body includes `password` |
| POST | `/users/me/export-data` | Returns `message` and optional `downloadUrl` |
| GET | `/users/me/instructor-stats` | |
| GET | `/users/me/instructor-students` | Paginated |
| GET | `/users/me/instructor-students/:studentId` | |
| POST | `/uploads/:type` | `multipart/form-data` |

**Bundles and promo codes**

| Method | Path | Notes |
|---|---|---|
| GET | `/bundles` | |
| GET | `/bundles/:slug` | |
| POST | `/promo-codes` | |
| GET | `/promo-codes/my` | Paginated |
| PATCH | `/promo-codes/:id` | Body includes `isActive` |
| POST | `/promo-codes/validate` | Body includes `code` |

**Payment methods**

| Method | Path | Notes |
|---|---|---|
| GET | `/payment-methods` | |
| POST | `/payment-methods` | |
| DELETE | `/payment-methods/:id` | |
| PATCH | `/payment-methods/:id/default` | |

**Gifts, leaderboard, and other**

| Method | Path | Notes |
|---|---|---|
| POST | `/gifts` | |
| GET | `/gifts/claim/:token` | |
| POST | `/gifts/claim/:token` | |
| GET | `/leaderboard` | Takes a period parameter |
| GET | `/tags/search` | Returns `string[]` |
| POST | `/newsletter/subscribe` | |
| POST | `/contact` | Returns `{ id, createdAt }` |
| POST | `/2fa/setup` | Returns `qrCode` and `secret` |
| POST | `/2fa/verify` | Body: `code`. Returns `backupCodes` |
| POST | `/2fa/disable` | |
| GET | `/2fa/status` | Returns `{ enabled }` |

`POST /api/analytics/web-vitals` is a route in the frontend itself (`src/app/api/analytics/web-vitals`), not a backend endpoint. It validates the body against `{ name: 'CLS' | 'FID' | 'INP' | 'LCP', value: number, rating: 'good' | 'needs-improvement' | 'poor', path?: string, timestamp?: number }`, returns `202 { ok: true }` for a valid metric and `400 { error, issues }` otherwise. Unknown fields are dropped and the body is not echoed back.

Some features fall back to `localStorage` when an API call fails, including announcements, notifications, and payment methods. Check the wrapper in `services.ts` before assuming a call reached the backend.

## Adding a new endpoint

1. Add the response type to `src/types` if the shape is new.
2. Add a method to the matching wrapper in `src/lib/api/services.ts`, returning `data.data`.
3. Add or update tests. Page tests usually mock the wrapper with `vi.mock('@/lib/api/services', ...)`. `src/lib/api/client.test.ts` covers the interceptors.
4. Add the endpoint to the table above.

## Local development

`e2e/mock-api-server.mjs` provides a mock backend for the Playwright tests. To run the frontend against a real backend, set `NEXT_PUBLIC_API_URL` in `.env.local`. `.env.example` shows the default.
