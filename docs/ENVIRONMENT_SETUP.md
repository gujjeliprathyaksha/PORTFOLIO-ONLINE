# Environment and Local Setup

## Requirements and quick start

- Node.js 20 or newer and npm.
- MongoDB locally or a reachable MongoDB deployment.

From the repository root, copy `BACKEND/.env.example` to `BACKEND/.env`, edit
the values, then run:

```powershell
cd BACKEND
npm install
npm run dev
```

In Windows PowerShell, copying the example can be done with:

```powershell
Copy-Item .env.example .env
```

The API listens on `PORT` (5000 by default). Check `GET /api/health`.
Development Swagger UI is available at `/api/docs` unless disabled with
`ENABLE_SWAGGER=false`. Create the first superadmin with
`npm run seed:admin`; the `SEED_ADMIN_*` values are required for that command.
Never commit `.env` or use example credentials in a deployment.

## Required configuration and CORS

Set `MONGODB_URI` and a long, random `JWT_ACCESS_SECRET`. Production also
requires `CORS_ORIGINS`, a comma-separated list of exact browser origins (for
example `https://portfolio.example.com`). Wildcards, URL paths, and trailing
slashes are rejected. Set every frontend origin explicitly; requests without
an `Origin` header are still usable for server-to-server clients but do not
receive CORS permission headers.

`ENABLE_SWAGGER` controls the interactive API documentation. It defaults to
enabled outside production and disabled in production; set it to `true` only
when the deployment should expose the docs.

## Frontend build configuration

The Vite frontend reads `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, and
`VITE_USE_MOCK` at build time. For a production deployment, configure these in
the frontend host's build environment and rebuild after changing them:

```text
VITE_API_BASE_URL=https://<api-host>/api
VITE_SOCKET_URL=https://<api-host>
VITE_USE_MOCK=false
```

`VITE_USE_MOCK=true` selects the sample-data adapter instead of the backend.
The localhost URLs in `FRONTEND/.env.example` are for local development only.
All `VITE_` values are included in browser-visible code; never place secrets in
them. Set the backend `CORS_ORIGINS` to the exact HTTPS frontend origin.

## Optional Redis

`REDIS_URL` is optional. When unset, the API uses a bounded in-memory cache.
When set, the backend loads ioredis and uses Redis for cached content. If
Redis cannot connect or a cache operation fails, the backend logs once
and falls back to memory; API startup and operation do not require Redis.
Memory cache entries are process-local and are lost on restart. Public list
data uses a 60-second TTL, GitHub data uses a 10-minute fresh TTL with a
30-day stale fallback, and AI portfolio context uses a five-minute TTL.

## Cloudinary uploads

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` for uploads and asset deletion. New Cloudinary
accounts block PDF delivery by default. In Cloudinary security settings,
enable **Allow delivery of PDF and ZIP files**; otherwise uploaded PDF links
may return HTTP 401.

Workspace-owner uploads require `CLOUDINARY_AUTH_TOKEN_KEY` as well. Configure
the Cloudinary authentication-token key to match this server-side value.
Workspace assets are uploaded as authenticated resources and served using
five-minute signed auth-token URLs. Without this setting, workspace upload,
download, and public portfolio asset delivery returns
`PRIVATE_ASSET_DELIVERY_UNAVAILABLE`; legacy public upload behavior is
unchanged. Never expose this key in frontend `VITE_` variables.

## GitHub

Set `GITHUB_TOKEN` optionally to provide authenticated GitHub API requests and
increase the API rate limit. Configure `githubUsername` in admin settings.
The contribution calendar is not implemented; it requires a GitHub GraphQL
token and separate GraphQL integration.

The connected-account API currently stores owner-entered profile links only;
it has no per-account OAuth flow, token storage, synchronization, or
provider-derived social metrics. It adds no environment variables. The
existing GitHub repository integration continues to use `GITHUB_TOKEN`.
LinkedIn remains a reviewed manual import and does not scrape or call an
unapproved LinkedIn API. Do not add OAuth credentials to frontend `VITE_`
variables; a future provider integration needs an approved provider app,
server-side credentials, callback configuration, and encrypted token storage.

## SMTP email

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`
to deliver contact notifications and admin replies. Set `ADMIN_NOTIFY_EMAIL`
as the fallback recipient when no notification email is configured in site
settings. Gmail SMTP requires a Google **App Password**; the account's normal
password will not work.

## Google Gemini

Set `GEMINI_API_KEY` and `GEMINI_MODEL` for AI features. Check the current
supported model name in Google AI Studio documentation before configuring
`GEMINI_MODEL`, since model names change. The API key is used only by the
backend provider.

## Tests and checks

```powershell
npm test
npm run lint
npm audit --omit=dev
```

Jest uses `mongodb-memory-server`; no external MongoDB service is needed for
the test suite. For deployment, use `npm ci`, then run lint and tests as in
the backend CI workflow.
