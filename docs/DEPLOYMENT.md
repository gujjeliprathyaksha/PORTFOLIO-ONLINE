# Production Deployment: MongoDB Atlas and Render

## Status

This guide prepares the backend for deployment. The Atlas cluster, Render
service, and production request checks are **not yet verified**. Do not treat
the API as production-ready until the checklist at the end has been run against
the actual Render URL.

Never commit production credentials or paste them into chat. Enter secrets
directly in the relevant dashboard or a temporary local shell.

## 1. Create the MongoDB Atlas database

1. Create an Atlas project and a free cluster.
2. Under **Database Access**, create a database user with a unique, strong
   password and only `readWrite` access to the portfolio database. This is a
   database user, not your Atlas account.
3. Under **Network Access**, add `0.0.0.0/0`. Render free instances do not have
   a fixed outbound IP address, so an IP allow-list cannot target the service.
   This permits connection attempts from any IP; use a long, unique password,
   least-privilege database access, and TLS, and restrict the network rule later
   if you move to an instance with fixed egress IPs.
4. In Atlas, choose **Connect → Drivers** and copy the Node.js connection URI.
   Include the database name, for example:

   ```text
   mongodb+srv://<db-user>:<url-encoded-password>@<cluster-host>/portfolio_online?retryWrites=true&w=majority
   ```

   URL-encode special characters in the username or password. Keep this URI
   private. Atlas `mongodb+srv://` connections use TLS; do not disable
   certificate verification.

## 2. Create and configure the Render web service

1. Create a Render **Web Service** connected to this repository.
2. Set:
   - **Root Directory:** `BACKEND` (uppercase). The repository directory is
     spelled `BACKEND`; Render's build environment is case-sensitive. Although
     the requested setting was `backend`, that lowercase path does not exist in
     this repository.
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add `NODE_VERSION=20` and set `NODE_ENV=production`.
4. Add the environment variables below in Render's environment settings. Add
   secrets directly in the dashboard, not to a committed `.env` file.

| Variable                | Production value                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `NODE_ENV`              | `production`                                                                                |
| `PORT`                  | Leave platform-managed; Render provides it.                                                 |
| `MONGODB_URI`           | Atlas URI including the database name.                                                      |
| `CORS_ORIGINS`          | Exact Vercel origin(s), comma-separated if needed, with no trailing slash.                  |
| `ENABLE_SWAGGER`        | `false` unless public API documentation is intentionally wanted.                            |
| `JWT_ACCESS_SECRET`     | A new, long, random secret. Generate it locally; enter it only in Render.                   |
| `JWT_ACCESS_EXPIRES`    | `15m`                                                                                       |
| `REFRESH_TOKEN_DAYS`    | `7`                                                                                         |
| `CLIENT_URL`            | Exact production Vercel origin, with no trailing slash.                                     |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name.                                                                      |
| `CLOUDINARY_API_KEY`    | Cloudinary API key.                                                                         |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret.                                                                      |
| `SMTP_HOST`             | SMTP host, if email/replies are enabled.                                                    |
| `SMTP_PORT`             | SMTP port, commonly `587`.                                                                  |
| `SMTP_USER`             | SMTP username, if email/replies are enabled.                                                |
| `SMTP_PASS`             | SMTP password or provider app password.                                                     |
| `MAIL_FROM`             | Sender address accepted by the SMTP provider.                                               |
| `ADMIN_NOTIFY_EMAIL`    | Owner address for contact notifications.                                                    |
| `GEMINI_API_KEY`        | Gemini API key if AI endpoints are enabled.                                                 |
| `GEMINI_MODEL`          | A currently available model name from Google AI Studio.                                     |
| `GITHUB_TOKEN`          | Optional; omit or leave empty if unauthenticated public API access is sufficient.           |
| `REDIS_URL`             | Optional; omit or leave empty to use in-memory caching.                                     |
| `SEED_ADMIN_NAME`       | **Do not set on Render.** Set temporarily for the local seed command below.                 |
| `SEED_ADMIN_EMAIL`      | **Do not set on Render.** Set temporarily for the local seed command below.                 |
| `SEED_ADMIN_PASSWORD`   | **Do not set on Render.** Set temporarily for the local seed command below, then remove it. |

`NODE_VERSION=20` is a Render setting in addition to the `.env.example`
variables. Render supplies `PORT`; do not override the assigned port.

`CORS_ORIGINS` and `CLIENT_URL` must exactly match the deployed Vercel origin,
including `https://`, and must not have a trailing slash. For example, use
`https://portfolio.example` rather than `https://portfolio.example/`. Add
additional exact origins only when they are intentionally supported; do not
use `*`.

To generate a JWT secret locally without committing it, run this on your own
machine and paste the output directly into Render's secret field:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"
```

Deploy the service and check Render's deploy logs. The health path must return
HTTP 200 and report that the database is connected. A responding process with
`database.connected: false` is not a successful deployment.

Cloudinary note: enable **Allow delivery of PDF and ZIP files** in Cloudinary's
security settings if resume PDF links are used.

## 3. Seed the first admin locally

Render's free plan does not provide a shell. Run the seed command from the
repository's `BACKEND` directory on a trusted local machine after Atlas and
Render are configured. Do not put the production seed password in a committed
file or in Render. Use a temporary PowerShell session:

```powershell
Set-Location .\BACKEND
$env:NODE_ENV = 'development'
$env:MONGODB_URI = 'mongodb+srv://<db-user>:<url-encoded-password>@<cluster-host>/portfolio_online?retryWrites=true&w=majority'
$bytes = New-Object byte[] 64
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_ACCESS_SECRET = [Convert]::ToBase64String($bytes)
$env:SEED_ADMIN_NAME = 'Portfolio Admin'
$env:SEED_ADMIN_EMAIL = 'admin@example.com'
$env:SEED_ADMIN_PASSWORD = '<unique-strong-initial-password>'

try {
  npm run seed:admin
  if ($LASTEXITCODE -ne 0) { throw 'Admin seeding failed; see the error above.' }
}
finally {
  'SEED_ADMIN_PASSWORD', 'SEED_ADMIN_EMAIL', 'SEED_ADMIN_NAME',
  'MONGODB_URI', 'JWT_ACCESS_SECRET' |
    ForEach-Object { Remove-Item "Env:\$_" -ErrorAction SilentlyContinue }
}
```

Replace the example URI and admin values locally; never send their values to
anyone. The random local JWT secret only satisfies configuration validation
for this one-off seed process and is not the Render secret. The script creates
an account only when no admin exists. It marks the seeded account to require a
password change; after first login, call `PATCH /api/auth/change-password`
before using admin endpoints. Remove any saved copy of the initial password
after the change.

## 4. Cross-site refresh cookies

The production auth controller sets the refresh cookie with `SameSite=None`,
`Secure`, `HttpOnly`, and path `/api/auth`; `app.js` trusts the Render proxy.
Keep the frontend and API on HTTPS. Frontend refresh/logout requests must send
credentials (for example, `credentials: 'include'` with `fetch`) and the API
must keep `CORS_ORIGINS` matched to the frontend origin. If refresh fails,
check the browser cookie attributes, exact CORS origin, and Render's forwarded
HTTPS configuration before changing cookie policy.

## 5. Render free-plan cold starts

Free Render services can sleep after inactivity. The first request after a
sleep may take up to about a minute. Allow for this during the first health
check and frontend testing; retry once after the service wakes. A cold start is
not the same as a failed health check.

## 6. Production verification

Run these checks against the deployed URL, not localhost. Use a test contact
submission and test image; upload and contact checks create production records,
and contact may send an email. Keep login credentials, access tokens, cookies,
Atlas URIs, and API keys out of terminal transcripts and chat.

Set the URL locally before testing:

```powershell
$api = 'https://<your-service>.onrender.com'
Invoke-RestMethod "$api/api/health"
Invoke-RestMethod "$api/api/skills"
```

Then verify every item below and record the date, status, and non-sensitive
result in `docs/IMPLEMENTATION_STATUS.md`.

| Check                       | How to verify                                                                                                                                                                                          | Result  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Health                      | `GET /api/health` returns 200, the success envelope, and `database.connected: true`.                                                                                                                   | Pending |
| Login                       | `POST /api/auth/login` with the seeded account returns an access token and sets the refresh cookie. Do not print or share either value.                                                                | Pending |
| First-login password change | `PATCH /api/auth/change-password` succeeds; subsequent admin requests no longer return `MUST_CHANGE_PASSWORD`.                                                                                         | Pending |
| Refresh                     | `POST /api/auth/refresh` with the login cookie returns a new access token and rotates the cookie.                                                                                                      | Pending |
| Logout                      | `POST /api/auth/logout` revokes the refresh session and clears the cookie.                                                                                                                             | Pending |
| Public list                 | `GET /api/skills` returns 200 with the expected public envelope.                                                                                                                                       | Pending |
| Image upload                | With an authenticated admin, multipart `POST /api/admin/uploads` using a small valid image and `folder=profile` returns a Cloudinary URL. Delete the test asset afterward if it is not to be retained. | Pending |
| Contact                     | `POST /api/contact` with valid test data returns 201; confirm the message and notification exist and, if SMTP is configured, the owner receives the notification.                                      | Pending |
| Socket.IO                   | Connect with the admin access token; submit a test contact and confirm the authenticated client receives `notification:new` and `message:new`.                                                         | Pending |
| AI                          | `POST /api/ai/chat` returns 200 and a plain-text reply when Gemini is configured; otherwise record the actual error code.                                                                              | Pending |
| Resume PDF                  | `GET /api/resume/generate?template=modern` returns 200, `Content-Type: application/pdf`, attachment disposition, and a response beginning `%PDF`.                                                      | Pending |

For the contact check, use a clearly identifiable test subject and message and
avoid real personal information. For Socket.IO, connect before submitting the
test contact so the notification event can be observed. An AI test may incur
provider usage. Do not mark an item passed unless its response or resulting
behavior was actually observed.

## Deployment handoff

The API URL is ready to give to the frontend developer only after the service
is deployed, the health check confirms MongoDB connectivity, and every
verification item above has an observed result. Production verification is
currently pending until the Atlas/Render service is provisioned and its public
URL is available.
