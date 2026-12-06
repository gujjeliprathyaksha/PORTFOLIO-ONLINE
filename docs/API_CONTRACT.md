# API Contract

All API routes are mounted under `/api`. Responses use JSON and a consistent envelope.

## Architecture baseline

The backend is a single-owner Express application backed by MongoDB. It is
not a multi-tenant system: no `tenantId`, hostname-to-workspace lookup,
owner/workspace relation, or tenant-scoped repository is implemented.

- [app.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/app.js)
  mounts public and admin routers and installs Helmet, CORS, the global
  limiter, JSON parsing, sanitization, HPP, and HTTP logging.
- [server.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/server.js)
  owns MongoDB connection, HTTP listening, Socket.IO initialization, and
  graceful shutdown.
- Route modules under
  [BACKEND/routes/](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/routes)
  separate public routers from `/api/admin/*` routers.
- Controllers implement handlers; Mongoose models persist portfolio data;
  validators reject malformed params, query values, and bodies; shared
  middleware supplies authentication and authorization.
- [crudFactory.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/utils/crudFactory.js)
  supplies common list/get/create/update/delete/reorder/visibility behavior,
  public visibility filtering, cache invalidation, activity logging, and
  content snapshots.
- [cloudinaryService.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/services/cloudinaryService.js)
  owns uploaded asset delivery and deletion.
- [tokenService.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/services/tokenService.js)
  owns access/refresh/reset token behavior.
- [sockets/index.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/sockets/index.js)
  authenticates Socket.IO connections and joins authenticated admins to the
  `admins` room. Socket.IO is notification transport only; writes remain REST.

The runtime tenant source is currently `single-application-owner`: all public
content, singleton settings/profile documents, contact messages, analytics,
resumes, and assets belong to the same portfolio deployment. Admin identity
comes from the bearer access token; refresh identity comes from the refresh
cookie. Hostname, `tenantId`, workspace slug, organization, and owner filter
are not route inputs and must not be inferred by clients.

This document is the shared frontend/backend contract. Existing route paths,
HTTP methods, success envelopes, and error envelopes are preserved. A future
tenant or workspace phase requires a separate contract revision and must not
reuse an undocumented field or existing route as a tenant identifier.

## Workspace and tenant isolation

The implemented system is a single-owner portfolio, not a multi-tenant SaaS
workspace. It has no tenant/workspace data model and no tenant ID, owner ID,
hostname, organization, or workspace slug in database records.

- Tenant context is not accepted from JSON bodies, query parameters, route
  parameters, or headers.
- [workspaceContext.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/middleware/workspaceContext.js)
  defines the server-fixed `single-owner` workspace context.
- Bearer authentication in [authenticate.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/middleware/authenticate.js)
  attaches the authenticated admin and fixed workspace context to the request.
- Socket authentication in [sockets/index.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/BACKEND/sockets/index.js)
  derives identity from the access token and rejects client workspace
  selectors. Socket events are sent only to the authenticated `admins` room.
- Public and owner data collections are global within this one deployment.
  They must not be interpreted as belonging to multiple workspaces.
- Public caches, GitHub caches, portfolio AI context, and public asset URLs
  are scoped by deployment/application identity, not a client workspace ID.
  There is currently no cross-workspace cache isolation requirement because
  only one owner/workspace exists.
- Client-supplied keys named `tenantId`, `tenant_id`, `workspaceId`,
  `workspace_id`, `ownerId`, or `owner_id` are rejected with
  `400 WORKSPACE_SELECTOR_NOT_ALLOWED`.

This implementation intentionally does not add speculative tenant columns,
indexes, migrations, route parameters, or cache-key prefixes. Such a change
would require a product-approved migration and a separate contract phase.

## Access classification

The system has no ordinary-user account role. "Authenticated user" therefore
does not exist as a separate implemented access class.

| Class | Implemented meaning | Required middleware |
| --- | --- | --- |
| Public | Anonymous visitor or public portfolio/client | Usually none; some routes have endpoint limits |
| Authenticated user | No implemented ordinary-user role | Not applicable |
| Workspace owner | Active regular or super-admin operating this portfolio | Bearer JWT, `requirePasswordChange` on admin routers |
| Super-admin | Admin role `superadmin` | Bearer JWT, password-change requirement, `authorize('superadmin')` |

Workspace owner access is the same as implemented `Admin` access: both
`admin` and `superadmin` may use ordinary `/api/admin/*` routes unless the
route itself requires `superadmin`. The `/api/admin/admins` routes create or
change admin accounts and are super-admin-only.

### Existing endpoint access matrix

| Endpoint group | Public | Workspace owner | Super-admin |
| --- | --- | --- | --- |
| `/api/health` | Read process/database health | — | — |
| `/api/auth/*` | Login, refresh, logout, forgot/reset | `/me`, password change | — |
| `/api/admin/admins/*` | — | — | Create/change admin status |
| `/api/profile`, `/api/settings/public`, `/api/translations/*`, `/api/skills`, `/api/projects/*`, `/api/github/*`, `/api/education`, `/api/certificates`, `/api/achievements`, `/api/career`, `/api/experience`, `/api/resume*`, `/api/blogs*` | Read public data only | Admin versions and writes | Admin write paths |
| `/api/admin/profile`, `settings`, `translations`, `skills`, `projects`, `uploads`, `education`, `certificates`, `achievements`, `career`, `experience`, `resumes`, `blogs`, `ai/knowledge`, `content-versions`, `activity-logs` | — | CRUD and history | CRUD and history |
| `/api/contact` | Submit limited contact | — | — |
| `/api/admin/messages/*`, `/api/admin/notifications/*`, `/api/admin/analytics/*`, `/api/admin/ai/draft` | — | Read/write by the authenticated owner | Same as owner |
| `GET /api/admin/ai/usage` | — | — | Read process-local reusable-AI quota usage |
| `/api/analytics/track` | Write privacy-limited public event | — | — |
| `/api/ai/*` public routes | Chat/explain/career guidance subject to settings and limits | — | — |

### Super-admin operations boundary

The existing `superadmin` role is a separate, database-verified admin role.
Only it can create or suspend admin accounts, and those changes are written to
the activity log. It can also read the current process's reusable-AI quota
snapshot at `GET /api/admin/ai/usage`; each read is activity-logged. The
snapshot contains active admin IDs, request counts, remaining quota, and reset
times only. It excludes IP addresses and account contact details, and is
process-local and cleared on restart.

Content reports and activity logs are scoped to this single portfolio. Report
moderation is available to its authenticated admins and status changes are
activity-logged. Existing analytics are owner-scoped, not platform-wide.

There are no customer accounts or workspace-management model, so platform
user/workspace suspension and platform-wide metrics are not implemented.
Subscription oversight remains deferred with Phase 13; no subscription or
billing behavior is added here. The existing public `/api/health` endpoint
continues to report basic process uptime and database connection state; no
privileged system diagnostics are exposed or added.

## Request validation rules

Joi validators convert and validate request params, query values, and JSON
bodies. Unknown object fields are rejected by the schemas unless the route
uses a schema that intentionally accepts nested fields. Mongo-sanitize,
express HPP, and the 100 KB JSON limit run globally.

Shared validation conventions:

- Object IDs: exactly 24 hexadecimal characters.
- Pagination: `page >= 1`, `limit >= 1` and `limit <= 100`; defaults vary by
  route but are usually `page=1, limit=20`.
- Emails: trimmed, lowercased, maximum 254 characters.
- Passwords: minimum 10 and maximum 72 UTF-8 bytes, containing at least one
  letter and one digit. Login permits a nonempty password for generic
  credential handling.
- Localized text: uses `en`, `te`, and `hi` fields where implemented.
- Free text: HTML is removed or text is sanitized; route-specific maximum
  lengths remain authoritative.
- Asset public IDs: uploaded assets must remain under the `portfolio/`
  prefix for deletion.

The frontend should not duplicate backend truth by making validation rules
invent a server-only constraint. F-2/localization behavior may consume
`localizedText[lang] || localizedText.en || ''`; this is a frontend fallback
contract and does not change the API payload shape.

## Security and API documentation

The server applies Helmet, credentialed CORS for exact configured origins
only, a global limit of 300 requests per 15 minutes per IP, a 100 KB JSON body
limit, Mongo operator sanitization, and HPP. Endpoint-specific limits are in
addition to the global limit. HTML is removed from user-authored free text.
Errors do not include stack traces; oversized JSON bodies return `413
PAYLOAD_TOO_LARGE`. Every `/api/admin` route requires an active bearer-token
admin who has completed any required password change.

When `ENABLE_SWAGGER` is enabled, `GET /api/docs` serves Swagger UI. It is
enabled by default outside production and disabled by default in production.
The hand-written `docs/openapi.js` inventory is checked against this contract
by Jest.

Public content lists are cached for 60 seconds. Admin writes invalidate the
corresponding public-list cache; writes to portfolio content also invalidate
the assistant context. Set `REDIS_URL` to use Redis, otherwise the API uses a
bounded in-memory cache and operates without Redis.

## Success

Successful requests return a 2xx status and a `data` payload:

```json
{
  "success": true,
  "data": {}
}
```

## Error

Failed requests return an appropriate non-2xx status and a stable machine-readable `code`:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "The requested resource was not found"
  }
}
```

Validation errors may include a `details` array in `error`. Error codes include
`VALIDATION_ERROR`, `CONFLICT`, `INVALID_OBJECT_ID`, `NOT_FOUND`, and
`INTERNAL_SERVER_ERROR`.

## Contract examples

The following examples reflect actual success envelopes and representative
handler payloads.

### Login

Request:

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "owner@example.com",
  "password": "Portfolio123"
}
```

Response:

```json
{
  "success": true,
  "data": {
    "accessToken": "<short-lived-jwt>",
    "admin": {
      "id": "507f1f77bcf86cd799439011",
      "name": "Portfolio Owner",
      "email": "owner@example.com",
      "role": "superadmin",
      "isActive": true,
      "mustChangePassword": false,
      "lastLoginAt": "2026-12-06T13:53:46.000Z"
    }
  }
}
```

The refresh token is not returned in JSON. It is set in an HttpOnly cookie
at the `/api/auth` path.

### Public profile

Request:

```http
GET /api/profile
```

Response:

```json
{
  "success": true,
  "data": {
    "profile": {
      "fullName": "Portfolio Owner",
      "headline": {
        "en": "Software Engineer",
        "te": "సాఫ్ట్‌వేర్ ఇంజనీర్",
        "hi": "सॉफ्टवेयर इंजीनियर"
      },
      "location": "Hyderabad",
      "email": "owner@example.com",
      "showPhone": false,
      "socialLinks": [
        {
          "platform": "github",
          "url": "https://github.com/owner",
          "label": "GitHub"
        }
      ]
    }
  }
}
```

`phone` is absent when `showPhone` is false. The frontend should not assume
it exists.

### Public settings

Request:

```http
GET /api/settings/public
```

Response:

```json
{
  "success": true,
  "data": {
    "settings": {
      "siteTitle": {
        "en": "Portfolio",
        "te": "పోర్ట్ఫోలియో",
        "hi": "पोर्टफोलियो"
      },
      "defaultLanguage": "en",
      "enabledLanguages": ["en", "te", "hi"],
      "theme": {
        "defaultMode": "dark",
        "accentColor": "#7c3aed"
      },
      "features": {
        "blog": true,
        "terminal": true,
        "voice": true,
        "github": true,
        "aiAssistant": true
      },
      "resume": {
        "defaultTemplate": "classic",
        "showEmail": true,
        "showPhone": false
      },
      "aiSettings": {
        "assistantName": "Portfolio Assistant",
        "maxHistory": 6
      }
    }
  }
}
```

This public shape intentionally excludes
`contact.notificationEmail` and `aiSettings.extraInstructions`.

### Contact submission

Request:

```http
POST /api/contact
Content-Type: application/json

{
  "type": "recruiter",
  "name": "Hiring Manager",
  "email": "hiring@example.com",
  "subject": "Interview opportunity",
  "message": "We would like to discuss a software engineering role.",
  "company": "Example Company",
  "website": ""
}
```

Successful response:

```json
{
  "success": true,
  "data": {
    "message": "Message sent successfully"
  }
}
```

### Upload

Multipart request fields are `file` and `folder`.

```http
POST /api/admin/uploads
Authorization: Bearer <access-token>
Content-Type: multipart/form-data

file=<image-or-pdf>
folder=projects
```

Successful response:

```json
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/example/image/upload/portfolio/projects/sample.png",
    "publicId": "portfolio/projects/sample",
    "resourceType": "image",
    "format": "png",
    "bytes": 12000
  }
}
```

`folder` is validated before upload and asset IDs are constrained to the
`portfolio/` namespace for deletion.

## Health

`GET /api/health` returns HTTP 200 with `status`, process `uptime` in seconds,
and database `state` and `connected` status in `data`.

## Admin authentication

There is no public registration endpoint. The first superadmin is created only
by `npm run seed:admin`; superadmins can create additional admin accounts.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/login` | Public, rate-limited |
| POST | `/api/auth/refresh` | Refresh-token cookie |
| POST | `/api/auth/logout` | Public; revokes the refresh-token cookie when present |
| GET | `/api/auth/me` | Bearer access token |
| PATCH | `/api/auth/change-password` | Bearer access token |
| POST | `/api/auth/forgot-password` | Public, rate-limited |
| POST | `/api/auth/reset-password` | Public, reset token |
| POST | `/api/admin/admins` | Superadmin |
| PATCH | `/api/admin/admins/:id/status` | Superadmin |
| GET | `/api/profile` | Public |
| GET | `/api/skills` | Public; visible skills only |
| GET | `/api/settings/public` | Public; safe fields only |
| GET | `/api/translations/:lang` | Public; `en`, `te`, or `hi` |
| GET | `/api/admin/profile` | Admin |
| PUT | `/api/admin/profile` | Admin |
| GET | `/api/admin/settings` | Admin |
| PUT | `/api/admin/settings` | Admin |
| GET | `/api/admin/skills` | Admin; includes hidden skills |
| GET | `/api/admin/skills/:id` | Admin |
| POST | `/api/admin/skills` | Admin |
| PATCH | `/api/admin/skills/reorder` | Admin |
| PATCH | `/api/admin/skills/:id/visibility` | Admin |
| PATCH | `/api/admin/skills/:id` | Admin |
| DELETE | `/api/admin/skills/:id` | Admin |
| GET | `/api/admin/translations/:lang` | Admin |
| PUT | `/api/admin/translations/:lang` | Admin; merges entries |

Login and refresh return `data.accessToken` and a sanitized `data.admin`.
Refresh tokens are opaque, stored only as SHA-256 hashes, and sent in the
HttpOnly `refreshToken` cookie with path `/api/auth`. Login failures use
`INVALID_CREDENTIALS` for both unknown email and wrong password. A fifth
failure locks the account for 15 minutes. Locked and disabled accounts also
receive generic login credentials errors so login responses do not confirm
whether or why an account exists. Internal activity logs retain the
`account_locked` or `account_disabled` reason. A replayed refresh token
revokes all refresh sessions for that admin.

The refresh cookie is HttpOnly, restricted to `/api/auth`, and uses `Secure`
plus `SameSite=None` in production. Development uses `Secure=false` and
`SameSite=Lax`. The access token is short-lived and is not stored in browser
cookies or local storage by the frontend. The frontend keeps it only in
memory and restores it through the refresh cookie for protected admin paths.

Login, refresh, and logout reject a browser `Origin` or `Referer` that is not
in the configured CORS origins or `CLIENT_URL`. Requests without either
browser header, such as same-origin server/API clients, remain allowed.
This origin check supplements credentialed CORS and the cookie `SameSite`
policy; it is not a replacement for exact production CORS configuration.

New admin creation returns a one-time `temporaryPassword`; the admin must
change it before accessing admin-protected routes. Passwords must contain at
least 10 characters, a letter, and a number. Responses never include
`passwordHash`.

Password reset requests always return the same generic success message. Reset
links are delivered by configured SMTP; reset tokens are never written to
application logs.

### Account lifecycle contract

- **Public registration:** absent and intentionally unsupported. There is no
  registration endpoint or public account creation flow.
- **Account creation:** only the seed script creates the first superadmin.
  Existing superadmins create regular admins. New admins receive a random
  temporary password and must set a new password before admin routes.
- **Invitation:** no invite-email or invitation-token model is implemented.
- **Email verification:** no account email-verification state or endpoint is
  implemented. Account status is `isActive`, not verified/unverified.
- **Login:** validates email/password, resets a successful account's failure
  counter, creates a refresh session, and returns an access token/admin.
- **Lockout:** five wrong passwords for a known account set a 15-minute
  lockout. Known locked and disabled accounts receive generic
  `INVALID_CREDENTIALS` responses to avoid account-state disclosure.
- **Password reset:** forgot-password is generic, reset tokens expire after
  30 minutes, successful reset revokes all refresh sessions, and reuse or
  expiry returns `400 INVALID_RESET_TOKEN`.
- **Password change:** requires the current password and a valid bearer access
  token, applies the password policy, clears temporary-password state, and
  revokes other refresh sessions.
- **Session expiry:** access tokens expire after `JWT_ACCESS_EXPIRES`
  (15 minutes by default). The frontend refreshes them through the refresh
  cookie. Refresh tokens expire after `REFRESH_TOKEN_DAYS` (7 days by
  default).
- **Session invalidation:** logout revokes the presented refresh token and
  clears the refresh cookie. Password reset revokes all refresh sessions.
  Replay of a refresh token revokes all sessions for that account.
- **Account status:** superadmins can activate/deactivate admins. Disabled
  accounts cannot use login or protected endpoints. Superadmins cannot
  disable themselves.
- **CSRF:** refresh, login, and logout reject disallowed browser origins or
  referers. Exact production CORS configuration remains required.

### Frontend auth flows

- Public `/admin/login` submits email/password to `POST /api/auth/login`.
  A successful response sets the in-memory access token and admin context;
  `mustChangePassword=true` routes to `/admin/change-password`.
- Protected admin routes call `POST /api/auth/refresh` on startup. If it
  succeeds, the frontend loads `/api/auth/me`; otherwise it clears auth and
  redirects to login.
- Axios retries one request with a refreshed access token when the response
  code is `TOKEN_EXPIRED`. Concurrent retries share one refresh promise.
- `/admin/forgot-password` calls the generic forgot-password endpoint.
- `/admin/reset-password` requires a reset token from the URL and calls
  `POST /api/auth/reset-password`; success redirects to login.
- `/admin/change-password` sends the current and new passwords to
  `PATCH /api/auth/change-password`.
- Logout calls `POST /api/auth/logout` and clears the in-memory access token
  and admin context even if logout delivery fails.
- Frontend screens should normalize `INVALID_CREDENTIALS`,
  `ACCOUNT_DISABLED`, `ACCOUNT_LOCKED`, `TOKEN_EXPIRED`,
  `INVALID_REFRESH_TOKEN`, `REFRESH_TOKEN_REUSED`,
  `INVALID_RESET_TOKEN`, `MUST_CHANGE_PASSWORD`, and `CSRF_ORIGIN_DENIED`.

Skills are sorted by `order`; public results always filter to `isVisible: true`.
Admin writes use the shared CRUD handlers and record activity. Updates,
visibility changes, reorders, deletes, profile/settings edits, and translation
edits snapshot the previous document in `ContentVersion`; at most 20 snapshots
are retained per document. Translation keys contain only ASCII letters,
digits, dots, and underscores, and values are plain text limited to 500
characters.

`GET /api/profile` returns `NOT_FOUND` until a profile is saved. Public profile
responses omit `phone` unless `showPhone` is true. Public settings are an
explicit safe projection and never contain `contact.notificationEmail` or
`aiSettings.extraInstructions`.

## Uploads, projects, and GitHub

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/admin/uploads` | Admin; multipart fields `file` and `folder` |
| DELETE | `/api/admin/uploads` | Admin; JSON `{ "publicId", "resourceType" }` |
| GET | `/api/projects` | Public; optional `search`, `category`, `tech`, `featured`, `page`, `limit` |
| GET | `/api/projects/:slug` | Public; visible project detail |
| GET | `/api/admin/projects` | Admin; includes hidden projects |
| GET | `/api/admin/projects/:id` | Admin |
| POST | `/api/admin/projects` | Admin |
| PATCH | `/api/admin/projects/reorder` | Admin |
| PATCH | `/api/admin/projects/:id/visibility` | Admin |
| PATCH | `/api/admin/projects/:id/publication` | Admin |
| PATCH | `/api/admin/projects/:id` | Admin |
| DELETE | `/api/admin/projects/:id` | Admin |
| GET | `/api/github/repos` | Public; optional `includeForks=true` |
| GET | `/api/github/profile` | Public |

Uploads accept JPEG, PNG, WebP (up to 5 MB), and PDF (up to 10 MB). The
declared MIME type and file signature must agree. Successful uploads return
`url`, `publicId`, `resourceType`, `format`, and `bytes`; only assets whose
public IDs start with `portfolio/` can be deleted. Replaced and deleted
project/profile assets are removed from Cloudinary best-effort.

Project list responses include summary fields only; project detail includes
the case study and architecture. Search is literal (regex-special characters
are escaped) and checks the English title and technology stack. Hidden
projects never appear publicly. Slugs are generated from the English title
and remain unchanged after creation.

Projects support backward-compatible `status=completed|in-progress`,
`isVisible`, `isFeatured`, `order`, and new
`publicationStatus=draft|published` plus `publishedAt`. Existing projects
without `publicationStatus` remain backward-compatible and are public only
when `isVisible=true`. New projects default to `publicationStatus=published`.
Admin publication changes use
`PATCH /api/admin/projects/:id/publication`.

Public project lists and details use explicit DTO allowlists. Public responses
omit internal IDs, Cloudinary `publicId`, byte counts, draft/publication
state, visibility state, and private owner fields. Public assets are included
only for projects that are visible and published. Project DTO asset objects
contain approved URL, resource type, format, alt text, and dimensions only.
Direct Cloudinary URLs remain provider-public delivery URLs; the API does not
currently offer signed/private asset delivery. Private-upload support requires
a future provider feature and must not be represented by this endpoint.

Project repository/demo URLs must use `http` or `https`, must not contain
credentials, and must not target localhost or private/reserved address ranges.
Project cover/gallery assets must be images under `portfolio/projects/`,
maximum 5 MB, with JPEG/PNG/WebP signatures and `jpg/png/webp` formats.

GitHub responses have a 10-minute fresh TTL and a 30-day stale fallback,
using Redis when configured or bounded process-local memory otherwise.
Repository responses use `data.items` with `name`, `description`, `language`, `stars`, `forks`,
`url`, `updatedAt`, and `topics`. A cached response is served when GitHub is
unavailable; without a cache, the API returns `503 GITHUB_UNAVAILABLE`.
Contribution calendars requiring GitHub GraphQL are not implemented.

### GitHub provider lifecycle

GitHub remains an official REST API integration. No GitHub pages are scraped.
The server credential is `GITHUB_TOKEN` from environment configuration.
Access tokens are never accepted from public clients and are never included
in success, status, import, cache, or error responses.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/github/repos` | Public; optional fork, page, and limit |
| GET | `/api/github/profile` | Public |
| GET | `/api/github/repos/:owner/:repo/readme-preview` | Public; configured owner only |
| GET | `/api/admin/github/connection` | Admin |
| PUT | `/api/admin/github/connection` | Admin; `{ "username": "github-user" }` |
| GET | `/api/admin/github/repos` | Admin |
| PUT | `/api/admin/github/repos/selection` | Admin; `{ "repositories": ["repo"] }` |
| POST | `/api/admin/github/refresh` | Admin |
| POST | `/api/admin/github/repos/:name/import` | Admin |

Repository listings contain name, description, language, stars, forks, URL,
update timestamp, topics, and `isSelected` for admin listing. Public listing
does not expose selection metadata. README previews are bounded to 2,000
characters and use the official GitHub readme endpoint.

Admin connection configuration stores only the public GitHub username in
portfolio settings. Credential storage remains server-side through
`GITHUB_TOKEN`. The connection status model stores sync state, timestamps,
rate-limit metadata, and sanitized errors but never credentials.

Manual refresh bypasses the 10-minute fresh cache and updates the 30-day stale
cache when the provider responds. Provider failures use stable codes:
`GITHUB_TIMEOUT` (`504`), `GITHUB_RATE_LIMITED` (`429`),
`GITHUB_RESOURCE_NOT_FOUND` (`404`), and `GITHUB_UNAVAILABLE` (`502`/`503`).
GitHub requests have an 8-second timeout. Rate-limit responses expose only
remaining/reset metadata and a retry-after value, never provider credentials.

Repository imports create or reuse a project using the repository name,
description, language, and GitHub URL. Re-importing an identical GitHub URL
returns the existing project and `imported=false`. The import remains
backward-compatible with existing project fields and does not overwrite
existing project content unless the existing project is the exact provider
match.

All GitHub admin routes require authentication and the completed-password
gate. Client tenant/workspace/owner fields are rejected by the centralized
workspace guard. The deployed system is currently single-owner, so there is
no tenant-specific GitHub credential or cache scope. A future tenant phase
must add server-derived tenant scoping and migrate existing data without
changing public response fields.

## Education, certificates, and achievements

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/education` | Public; optional `level` filter |
| GET | `/api/admin/education` | Admin; includes hidden entries |
| GET | `/api/admin/education/:id` | Admin |
| POST | `/api/admin/education` | Admin |
| PATCH | `/api/admin/education/reorder` | Admin |
| PATCH | `/api/admin/education/:id/visibility` | Admin |
| PATCH | `/api/admin/education/:id` | Admin |
| DELETE | `/api/admin/education/:id` | Admin |
| GET | `/api/certificates` | Public; optional `q` search and `category` filter |
| GET | `/api/admin/certificates` | Admin; includes hidden entries |
| GET | `/api/admin/certificates/:id` | Admin |
| POST | `/api/admin/certificates` | Admin |
| PATCH | `/api/admin/certificates/reorder` | Admin |
| PATCH | `/api/admin/certificates/:id/visibility` | Admin |
| PATCH | `/api/admin/certificates/:id` | Admin |
| DELETE | `/api/admin/certificates/:id` | Admin |
| GET | `/api/achievements` | Public; optional `type` filter |
| GET | `/api/admin/achievements` | Admin; includes hidden entries |
| GET | `/api/admin/achievements/:id` | Admin |
| POST | `/api/admin/achievements` | Admin |
| PATCH | `/api/admin/achievements/reorder` | Admin |
| PATCH | `/api/admin/achievements/:id/visibility` | Admin |
| PATCH | `/api/admin/achievements/:id` | Admin |
| DELETE | `/api/admin/achievements/:id` | Admin |

Education is ordered by configured `order`, then descending `startYear`;
`endYear: null` denotes ongoing education. A non-null end year must not
precede its start year. Certificate search (`q`) matches the English title
and issuer; certificate image and optional PDF file assets are returned in
public results. Certificate expiry cannot precede issue date, and
verification is represented only by its optional URL. Achievements are
ordered by date descending and may be filtered by type. All three modules
exclude hidden entries publicly, use admin CRUD/version snapshots, and clean
up replaced or deleted Cloudinary assets best-effort.

## Career journey and experience

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/career` | Public; optional `type` filter |
| GET | `/api/admin/career` | Admin; includes hidden milestones |
| GET | `/api/admin/career/:id` | Admin |
| POST | `/api/admin/career` | Admin |
| PATCH | `/api/admin/career/reorder` | Admin |
| PATCH | `/api/admin/career/:id/visibility` | Admin |
| PATCH | `/api/admin/career/:id` | Admin |
| DELETE | `/api/admin/career/:id` | Admin |
| GET | `/api/experience` | Public |
| GET | `/api/admin/experience` | Admin; includes hidden positions |
| GET | `/api/admin/experience/:id` | Admin |
| POST | `/api/admin/experience` | Admin |
| PATCH | `/api/admin/experience/reorder` | Admin |
| PATCH | `/api/admin/experience/:id/visibility` | Admin |
| PATCH | `/api/admin/experience/:id` | Admin |
| DELETE | `/api/admin/experience/:id` | Admin |

Career milestones require a date; `currently_learning` entries require
progress from 0 to 100, and `upcoming_goal` entries require a target date not
earlier than the milestone date. Experience positions are sorted with current
roles first, then descending start date. Current positions must not have an
end date; non-current positions require an end date on or after the start
date. Both resources are hidden from public results when `isVisible` is false
and use the shared CRUD activity/version behavior.

## Resumes and blog

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/resume` | Public; active uploaded resume metadata |
| GET | `/api/resume/generate` | Public; PDF download; optional `template=modern|classic|minimal` |
| GET | `/api/admin/resumes` | Admin; all resume versions |
| GET | `/api/admin/resumes/:id` | Admin |
| POST | `/api/admin/resumes` | Admin; asset returned by the resume-folder upload |
| PATCH | `/api/admin/resumes/:id/activate` | Admin |
| DELETE | `/api/admin/resumes/:id` | Admin; inactive versions only |
| GET | `/api/blogs` | Public; optional `search`, `category`, and `tag` |
| GET | `/api/blogs/:slug` | Public; post plus up to three related posts |
| GET | `/api/admin/blogs` | Admin; includes drafts and scheduled posts |
| GET | `/api/admin/blogs/:id` | Admin |
| POST | `/api/admin/blogs` | Admin |
| PATCH | `/api/admin/blogs/:id/status` | Admin; publish or unpublish |
| PATCH | `/api/admin/blogs/:id` | Admin; content fields |
| DELETE | `/api/admin/blogs/:id` | Admin |

Resume files must be PDF assets uploaded to the `resumes` folder. Activation
keeps at most one active version; deleting that version returns `409 CONFLICT`.
The generated PDF uses saved profile, visible education/experience/skills/
certificates, and up to four featured visible projects. Contact fields honor
`settings.resume.showEmail` and `showPhone`; empty sections are omitted.
Generation is English-only because the built-in PDF fonts do not support
Telugu or Hindi text.

Public blogs include only published posts whose `publishedAt` is not in the
future. Search covers title, tags, and category; related posts share category
or at least one tag and never include the current post. Reading time is
computed from English content at 200 words per minute, with a one-minute
minimum.

## Contact, messages, and notifications

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/contact` | Public; five submissions per hour per IP |
| GET | `/api/admin/messages` | Admin; optional `type`, `status`, `search`, `page`, and `limit` |
| GET | `/api/admin/messages/:id` | Admin; does not change message status |
| PATCH | `/api/admin/messages/:id/status` | Admin; explicit status update |
| POST | `/api/admin/messages/:id/reply` | Admin; sends a plain-text email |
| GET | `/api/admin/notifications` | Admin; optional `isRead`, `page`, and `limit` |
| GET | `/api/admin/notifications/unread-count` | Admin |
| PATCH | `/api/admin/notifications/:id/read` | Admin |
| PATCH | `/api/admin/notifications/read-all` | Admin |

Contact submissions accept `type`, `name`, `email`, `subject`, and `message`,
with optional `company` and honeypot `website` fields. Text is stored without
HTML. A filled honeypot receives the same `201` response but is not saved.
Valid submissions are stored with status `new` and create an admin
notification. The owner email is sent to `settings.contact.notificationEmail`
or, if unset, `ADMIN_NOTIFY_EMAIL`. Email delivery failures do not discard a
saved contact submission.

Admin message statuses are `new`, `read`, `replied`, and `archived`. Replies
are recorded only after the visitor email succeeds; missing SMTP returns
`503 EMAIL_NOT_CONFIGURED`, and delivery failure returns `502 EMAIL_FAILED`
without recording the reply. Notification lists are paginated and sorted
newest first.

## Real-time admin events

The Socket.IO endpoint uses the same allowed origins and credential policy as
the API. Clients authenticate with the access token in
`handshake.auth.token`; inactive or unauthenticated admins are rejected.
Authenticated sockets join the `admins` room. The server emits
`notification:new` with the saved notification, `notification:unreadCount`
with the current unread count, and `message:new` with `{ id, type, name,
subject, createdAt }`. Marking one or all notifications read emits an updated
unread count. Clients do not mutate data through Socket.IO; writes remain
REST-only.

## AI features

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/ai/chat` | Public; 10 requests per 10 minutes per IP |
| POST | `/api/ai/explain-project` | Public; 10 requests per 10 minutes per IP |
| POST | `/api/ai/career-guidance` | Public; 10 requests per 10 minutes per IP |
| POST | `/api/admin/ai/draft` | Admin |
| GET | `/api/admin/ai/knowledge` | Admin |
| GET | `/api/admin/ai/knowledge/:id` | Admin |
| POST | `/api/admin/ai/knowledge` | Admin |
| PATCH | `/api/admin/ai/knowledge/reorder` | Admin |
| PATCH | `/api/admin/ai/knowledge/:id/visibility` | Admin |
| PATCH | `/api/admin/ai/knowledge/:id` | Admin |
| DELETE | `/api/admin/ai/knowledge/:id` | Admin |

Public AI routes are disabled with `404 NOT_FOUND` when
`settings.features.aiAssistant` is false. Provider errors, timeouts, or missing
Gemini configuration return `503 AI_UNAVAILABLE`; malformed career-guidance
JSON returns `502 AI_BAD_RESPONSE`. The Gemini API key stays on the backend.
Set `GEMINI_MODEL` to a currently supported model name from Google AI Studio;
model names change over time.

Chat history is supplied by the client and limited to the latest
`settings.aiSettings.maxHistory` entries (default six). The assistant context
contains only visible portfolio content, cached for five minutes using Redis
when configured or memory otherwise, and excludes
the profile phone number. Admin-generated drafts are suggestions only and are
never persisted automatically. Career guidance returns validated JSON and
roadmap durations are estimates.

### Reusable AI operations

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/admin/ai/operation` | Admin; 20 requests per workspace identity/hour |

The operation endpoint wraps the existing Gemini provider and shared provider
configuration. Supported `operation` values are:
`about`, `project_description`, `readme`, `resume_review`, `career_roadmap`,
`skill_gap`, `interview_prep`, `mock_interview`, `cover_letter`,
`job_description`, `application_assistance`, and `linkedin_post`.

Every response contains:

```json
{
  "success": true,
  "data": {
    "operation": "project_description",
    "draft": "Generated text",
    "saved": false
  }
}
```

Generated content is never written to a content model automatically. `saved`
is always `false`; saving requires a separate, existing owner CRUD/content
mutation explicitly approved by the user. No AI chat or draft history is
persisted unless a future privacy/retention policy is approved.

Operations use only facts supplied in `input`. They must not claim facts from
LinkedIn, GitHub, resumes, job descriptions, or other sources when that
source content was not supplied. The provider key remains server-side,
provider failures return `503 AI_UNAVAILABLE`, timeouts return
`504 AI_TIMEOUT`, and malformed or unusable output returns
`502 AI_BAD_RESPONSE`.

The public AI routes retain their existing 10 requests/10 minutes IP limit.
Admin reusable operations add a 20 requests/hour workspace/admin quota and
require authentication plus completed temporary-password state. Quota state
is process-local and resets on restart; production Redis-backed quotas require
an explicit future implementation.

`GET /api/admin/ai/usage` is superadmin-only and returns only active in-process
quota records for authenticated admins. Reading this snapshot writes an
`ai_usage_viewed` activity event. It does not expose public AI request counts or
provide durable/platform-wide usage analytics.

## Analytics, content history, and activity logs

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/analytics/track` | Public; 60 requests per minute per IP |
| GET | `/api/admin/analytics/summary` | Admin; optional `from`, `to` |
| GET | `/api/admin/analytics/timeseries` | Admin; optional `from`, `to`, `type`, `interval` |
| GET | `/api/admin/content-versions` | Admin; required `model`, `docId` |
| GET | `/api/admin/content-versions/compare` | Admin; required version IDs `a`, `b` |
| GET | `/api/admin/content-versions/:id` | Admin; includes snapshot data |
| POST | `/api/admin/content-versions/:id/restore` | Admin |
| GET | `/api/admin/activity-logs` | Admin; optional `actor`, `action`, `from`, `to`, `page`, `limit` |

Analytics types are `page_view`, `project_view`, `blog_view`,
`resume_download`, `github_click`, `linkedin_click`, `contact_submit`, and
`ai_chat`. Public tracking accepts only the first six; contact submissions
and portfolio chats are recorded server-side. Events store only an optional
target, section, referrer host, UTC day, and timestamp—never an IP address,
user agent, or visitor identifier. Events expire after 400 days.

Summary defaults to the latest 30 UTC days and accepts at most 366 days,
inclusive. Timeseries defaults to daily counts and fills missing days or
months with zero. Content version listing omits snapshot bodies; detail and
compare include them. Compare accepts versions of the same registered model
and document. Restore snapshots the current document before applying prior
data and never restores IDs, timestamps, or password-related fields.
Unregistered models are rejected. Activity logs are paginated newest first.

## Themes, publishing, SEO, and custom domains

The existing CMS uses `isVisible`, draft/published status where supported,
publication dates, and immutable public slugs. Public content must satisfy both
visibility and publication rules. Existing slug generation remains:
English-title slugification plus `-2`, `-3`, and so on for collisions.

Owner settings support:

- Theme default mode, accent color, font family, and radius.
- Public robots indexing and sitemap enablement.
- Localized SEO title/description and social preview image URL.
- Existing portfolio feature flags, resume settings, GitHub settings, and
  private contact/AI settings.

Public settings expose theme/publishing/SEO fields only. Private notification
email and AI extra instructions remain excluded.

Project and blog resources accept localized SEO title/description and a social
preview URL. Public DTOs expose only approved metadata and never private owner,
tenant, or server fields. Draft, scheduled, hidden, and unpublished resources
are absent from public detail/list routes and the sitemap.

`GET /robots.txt` is public and reflects `publishing.robotsIndex`.
`GET /sitemap.xml` is public only when `publishing.sitemapEnabled=true`.
The sitemap uses `CLIENT_URL` as the origin and includes only public,
published projects, blogs, and services. It does not promise a custom domain.

Custom domains are **not implemented**. The system has no DNS/domain
verification flow, certificate provisioning, hostname routing, tenant-domain
mapping, or approved deployment integration. Domain names supplied in API
payloads are rejected. Do not claim custom-domain support until infrastructure
and DNS verification are designed and deployed.

### Privacy, workspace scope, reconnects, and retention

Public analytics accepts only portfolio metrics and supported event types.
It stores event type, optional target/section, referrer hostname, UTC day,
and timestamp. It does not store IP addresses or user agents. A client may
send `X-Analytics-Event-ID` for reconnect/double-submit deduplication; the
server stores only a SHA-256 derived key and discards duplicate events.

Analytics, activity logs, and notifications include the server-derived
`single-owner` workspace scope. Admin summaries and timeseries aggregate only
that workspace. Client-supplied tenant/workspace/owner fields are rejected.

Analytics events expire after 400 days. Activity and notification retention
follow the existing database lifecycle; no new indefinite personal activity
collection is added. Notification and activity endpoints are owner-authenticated
and remain paginated.

Socket.IO authenticates the access token and requires active admin status.
No tenant ID is accepted from client handshake fields. Authenticated sockets
join `workspace:single-owner:admins`. Reconnects reauthenticate through the
access-token handshake and REST refresh logic. A reconnect must not create a
second workspace membership or mutate server state. Notification events are
deduplicated by UI/realtime event ID only where the client supplies one;
REST state remains the source of truth.

## Portfolio content modules

Existing profile, skills, education, experience, certifications,
achievements, projects, social links, resume, and blog modules remain the
shared portfolio content source. Internships are represented by experience
entries whose `type` is `internship`; no separate internship model or route
is needed.

Public portfolio rules are:

- Projects, skills, education, certificates, achievements, career milestones,
  experience, and AI knowledge require `isVisible=true`.
- Published blogs require `status=published`, a publication date not in the
  future, and never expose drafts or scheduled posts.
- Testimonials, services, and custom sections require both
  `status=published`, `publishedAt <= now`, and `isVisible=true`.
- Public DTOs omit account fields, admin activity, draft state, visibility
  state, internal IDs where the resource has a public slug/key, and
  server-only notification/settings fields.
- Owner routes require an authenticated active admin and completed temporary
  password change. Account roles do not change portfolio ownership.

### Testimonials

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/testimonials` | Public, paginated |
| GET | `/api/admin/testimonials` | Admin |
| GET | `/api/admin/testimonials/:id` | Admin |
| POST | `/api/admin/testimonials` | Admin |
| PATCH | `/api/admin/testimonials/reorder` | Admin |
| PATCH | `/api/admin/testimonials/:id/status` | Admin |
| PATCH | `/api/admin/testimonials/:id/visibility` | Admin |
| PATCH | `/api/admin/testimonials/:id` | Admin |
| DELETE | `/api/admin/testimonials/:id` | Admin |

Testimonials require `name` and a localized `quote`; optional fields include
role, company, avatar, rating (`1` to `5`), status, publish date, visibility,
and order.

### Services

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/services` | Public, paginated |
| GET | `/api/services/:slug` | Public; published service only |
| GET | `/api/admin/services` | Admin |
| GET | `/api/admin/services/:id` | Admin |
| POST | `/api/admin/services` | Admin |
| PATCH | `/api/admin/services/reorder` | Admin |
| PATCH | `/api/admin/services/:id/status` | Admin |
| PATCH | `/api/admin/services/:id/visibility` | Admin |
| PATCH | `/api/admin/services/:id` | Admin |
| DELETE | `/api/admin/services/:id` | Admin |

Services require an English title. The immutable slug is generated from the
English title and remains unchanged after creation. Optional localized
summary, description, icon, status, publish date, visibility, and order are
supported.

### Custom sections

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/sections` | Public, paginated |
| GET | `/api/sections/:key` | Public; published section only |
| GET | `/api/admin/sections` | Admin |
| GET | `/api/admin/sections/:id` | Admin |
| POST | `/api/admin/sections` | Admin |
| PATCH | `/api/admin/sections/reorder` | Admin |
| PATCH | `/api/admin/sections/:id/status` | Admin |
| PATCH | `/api/admin/sections/:id/visibility` | Admin |
| PATCH | `/api/admin/sections/:id` | Admin |
| DELETE | `/api/admin/sections/:id` | Admin |

Custom sections require an immutable lower-case `key`, localized `title`,
and localized `content`. Keys accept letters, digits, hyphens, and underscores.

### SEO fields

The profile accepts optional `seo.title`, `seo.description`, `seo.keywords`,
and `seo.ogImage`. Public profile responses include these SEO fields only
from the profile DTO; notification email and other settings remain private.

Public testimonial/service/section pagination uses `page` and `limit`,
defaulting to page `1` and limit `10`, with limit capped at `50`.

### LinkedIn capability and manual import

The implementation has no LinkedIn OAuth, official LinkedIn API connection,
account login automation, scraping, or background synchronization. Only
LinkedIn profile links are currently supported through the existing
`socialLinks` profile field.

Official LinkedIn API support would require approved product/API access,
granted user scopes, OAuth credential handling, and a provider-specific
contract. Those credentials and scopes are not currently configured, and no
LinkedIn API or profile data is returned by the backend. Public LinkedIn data
must not be fabricated or inferred.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/admin/linkedin/preview-manual` | Admin |
| POST | `/api/admin/linkedin/import-manual` | Admin; explicit review required |

Manual payloads may contain a LinkedIn HTTPS profile URL plus manually
reviewed profile headline/summary/location, experience, education, and skills.
Only `linkedin.com` or its subdomains are accepted for LinkedIn URLs.

The preview endpoint performs validation and sanitization but does not persist
anything. The import endpoint requires `approved=true` and `reviewedAt` and
persists manually entered records with `isVisible=false`. Existing owner
visibility controls must be used before public publication. Profile headline,
summary, location, and LinkedIn social link are applied only to the existing
profile when a profile already exists.

Manual imports do not copy credentials, private LinkedIn fields, endorsements,
recommendations, or fields the user did not provide. Experience and education
date rules are the same as existing models. Imported records remain in the
single-owner workspace and cannot use client-supplied tenant/workspace fields.

### Resume and job application management

Existing resume version routes are admin-only for CRUD/activation and public
for the active resume metadata and PDF generation. Resume records support
metadata `locale`, `targetRole`, `source`, and `parseStatus`. Parsed text is
not implemented or returned; parsing is currently marked unsupported/not
requested. Uploaded PDF files remain behind the existing Cloudinary public-ID
and owner-route controls; public access exposes only the active resume URL.

Career milestones support existing progress and target-date fields plus an
optional IANA `timezone`. Date-only career fields are interpreted in UTC and
must use ISO dates consistently.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/admin/job-applications` | Admin |
| POST | `/api/admin/job-applications` | Admin |
| GET | `/api/admin/job-applications/:id` | Admin |
| PATCH | `/api/admin/job-applications/:id` | Admin |
| PATCH | `/api/admin/job-applications/:id/status` | Admin |
| DELETE | `/api/admin/job-applications/:id` | Admin |
| GET | `/api/admin/job-applications/export.csv` | Admin |

Job application statuses are `saved`, `applied`, `interview`, `offer`,
`rejected`, `withdrawn`, `accepted`, `declined`, and `discarded`.
Transitions are restricted: saved can become applied or discarded; applied
can become interview, rejected, offer, or withdrawn; interview can become
offer, rejected, or withdrawn; offer can become accepted or declined.
Terminal states cannot transition.

Application timestamps use ISO 8601 UTC for storage. `timezone` is an IANA
timezone used to present local interview/application dates consistently.
CSV exports are authorized and escape cells beginning with `=`, `+`, `-`, or
`@`, as well as tab or carriage-return prefixes, by prefixing an apostrophe.
Export files are not public and are scoped to the server-derived single-owner
workspace.

## Community and discovery

Community/discovery is intentionally limited because ordinary public-user
accounts are not approved or implemented. The system supports public discovery
of the single portfolio, public collaboration requests through the existing
`POST /api/contact` endpoint with `type=collaboration`, and public content
reporting with owner moderation.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/discovery/search` | Public, 60 requests/minute |
| POST | `/api/discovery/reports` | Public, 5 reports/hour |
| GET | `/api/admin/discovery-reports` | Admin |
| PATCH | `/api/admin/discovery-reports/:id` | Admin |

Report status changes create a `content_report_status_changed` activity log
entry containing the new status and the acting admin.

Discovery search accepts `q`, `skill`, `page`, and `limit` with limit capped
at 50. It indexes only visible published projects, visible skills, and a profile
whose `isDiscoverable=true`. Public results use allowlisted fields only:
name/headline/introduction/location/featured/photo URL/languages for the profile,
and title/slug/short description/category/technology/featured/order for projects.
Email, phone, notification settings, private IDs, assets' public IDs, and
server-only fields are omitted.

Profile private mode is `isDiscoverable=false`. Hidden/draft/scheduled portfolio
content is excluded. Since there is no public-user account model, bookmarks,
follows, direct messages beyond existing contact, and public social identities
are not implemented. Adding those features requires separate account,
privacy, retention, block, and moderation approval.

Content reports include target type/slug/ID, reason, optional details, and
moderation status (`open`, `reviewed`, `dismissed`, `actioned`). Reports never
store IP addresses or user agents. Owner moderation routes require auth and
the completed-password gate. Cross-tenant tenant/workspace fields are rejected.

## Missing frontend requirements

The items below are requirements or contract gaps visible from the existing
frontend/backend code comparison. They are proposals for later frontend work,
not additions to the backend API.

### F-2 localization coordination

F-2 owns the frontend fallback and language persistence behavior. Before
changing any localized shared structure, coordinate with F-2 because:

- Backend localized fields use objects with `en`, `te`, and `hi`.
- [i18n/index.js](/C:/Users/YTC%20CHINTAPALLI/Desktop/PORTFOLIO%20ONLINE/FRONTEND/src/i18n/index.js)
  resolves a localized field with `field[lang] || field.en || ''`.
- UI translation keys resolve from runtime overrides, bundled language JSON,
  then bundled English, then the key itself.
- Public API responses do not contain an explicit frontend locale fallback
  policy.

Phase 1 makes no change to those structures. F-2 must remain the authority
for frontend fallback behavior and test fixtures until a separate approved
shared contract change is made.

### Frontend gaps to add in implementation phases

- Add a browser-test environment setup that provides `localStorage` and
  `window`, and make `VITE_USE_MOCK=true` or the mock adapter work in Vitest.
- Replace fragile direct `localStorage`/`window` assumptions with guarded
  test and SSR-safe access where they are exercised outside normal rendering.
- Cover 401, `TOKEN_EXPIRED`, and refresh-cookie flows in tests for the real
  Axios contract rather than only mock callbacks.
- Add frontend fixtures for absent optional fields, especially public
  `profile.phone`, because public serialization can omit it.
- Add frontend fixtures for public settings omitting notification email,
  extra Gemini instructions, and any server-only admin fields.
- Add explicit UI handling for `MUST_CHANGE_PASSWORD`, so a 403 response
  routes a temporary-password owner to `/admin/change-password`.
- Add explicit handling for reset, lockout, refresh reuse, and account-disabled
  auth codes already returned by the backend.
- Distinguish `NETWORK_ERROR`, rate-limit codes, `AI_UNAVAILABLE`,
  `EMAIL_NOT_CONFIGURED`, and Cloudinary/file errors from generic server errors.
- Keep upload form fields as `file` and `folder`; do not infer an unimplemented
  asset ownership or tenant field.
- Keep Socket.IO event handling limited to notification transport and retain
  REST as the source of truth for mutations.
- Fix the frontend CI working directory and lockfile paths from lowercase
  `frontend` to repository-correct `FRONTEND`.

These frontend requirements do not authorize new backend routes, fields,
tenant parameters, or endpoint response shapes.
