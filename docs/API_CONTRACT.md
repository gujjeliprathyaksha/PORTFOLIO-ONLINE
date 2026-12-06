# API Contract

All API routes are mounted under `/api`. Responses use JSON and a consistent envelope.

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
failure locks the account for 15 minutes. A replayed refresh token revokes all
refresh sessions for that admin.

New admin creation returns a one-time `temporaryPassword`; the admin must
change it before accessing admin-protected routes. Passwords must contain at
least 10 characters, a letter, and a number. Responses never include
`passwordHash`.

Password reset requests always return the same generic success message. Reset
links are delivered by configured SMTP; reset tokens are never written to
application logs.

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

GitHub responses have a 10-minute fresh TTL and a 30-day stale fallback,
using Redis when configured or bounded process-local memory otherwise.
Repository responses use `data.items` with `name`, `description`, `language`, `stars`, `forks`,
`url`, `updatedAt`, and `topics`. A cached response is served when GitHub is
unavailable; without a cache, the API returns `503 GITHUB_UNAVAILABLE`.
Contribution calendars requiring GitHub GraphQL are not implemented.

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
