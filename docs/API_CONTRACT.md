API CONTRACT v1 (shared by backend and frontend)
1. BASE URL
Development: http://localhost:5000/api
Production: https://<render-app>.onrender.com/api
2. RESPONSE ENVELOPE (every JSON response)
Success: { success: true, message: string, data: any, meta?: { page, limit,
total, totalPages } }
Error: { success: false, message: string, code: string, errors?: [ { field,
message } ] }
meta only appears on paginated lists. Never return an empty 204; always
return the envelope.
3. STATUS AND ERROR CODES
200 OK, 201 Created.
400 VALIDATION_ERROR or BAD_REQUEST
401 UNAUTHENTICATED, TOKEN_EXPIRED, INVALID_CREDENTIALS
403 FORBIDDEN, ACCOUNT_DISABLED, MUST_CHANGE_PASSWORD
404 NOT_FOUND
409 CONFLICT
413 FILE_TOO_LARGE
415 UNSUPPORTED_FILE_TYPE
423 ACCOUNT_LOCKED
429 RATE_LIMITED
500 SERVER_ERROR
502 AI_BAD_RESPONSE, EMAIL_FAILED
503 AI_UNAVAILABLE, GITHUB_UNAVAILABLE, EMAIL_NOT_CONFIGURED
An expired access token MUST return 401 with code TOKEN_EXPIRED (the frontend
uses it to refresh silently).
4. LOCALIZED TEXT (LText)
An object { en: string, te?: string, hi?: string }. en is required. Public
APIs return the full object; the frontend picks the language and falls back
to en.
Page 3 of 27
5. ASSET OBJECT
{ url, publicId, resourceType, format, bytes }
6. PAGINATION AND QUERY
?page=1&limit=10 (default page 1, limit 10, max 50). Optional search,
category, tag, sort.
Public lists return only isVisible: true items (blogs: status published).
Admin lists include hidden items.
7. AUTHENTICATION
Login returns data: { accessToken, admin: { id, name, email, role,
mustChangePassword } } and sets the cookie refreshToken (httpOnly, path
/api/auth, 7 days; production Secure and SameSite=None, development
SameSite=Lax).
Access token: JWT, 15 minutes, sent as Authorization: Bearer <accessToken>
ROles: superadmin, admin. Only superadmin manages admin accounts.
CORS allows only origins listed in CORS_ORIGINS, with credentials.
8. ENDPOINTS
System and auth:
GET /health (public)
POST /auth/login (public)
POST /auth/refresh (refresh cookie)
POST /auth/logout (refresh cookie)
GET /auth/me (admin)
PATCH /auth/change-password (admin)
POST /auth/forgot-password (public)
POST /auth/reset-password (public)
GET, POST /admin/admins (superadmin)
PATCH /admin/admins/:id/status (superadmin)
Public reads:
GET /settings/public, /translations/:lang, /profile
GET /skills, /education, /certificates, /achievements, /career, /experience
GET /projects and /projects/:slug
GET /blogs and /blogs/:slug
GET /resume (active uploaded resume) and /resume/generate?
template=modern|classic|minimal
GET /github/profile and /github/repos
Public writes (rate limited):
POST /contact (contact, recruiter or collaboration mePOST /analytics/track (one aggregate event)
POST /ai/chat
POST /ai/explain-project
POST /ai/career-guidance
Admin (all need a valid access token):
GET, PUT /admin/profile and GET, PUT /admin/settings
GET, PUT /admin/translations/:lang (body { entries: { key: value } })
Standard resources: /admin/skills, /admin/projects, /admin/education,
/admin/certificates, /admin/achievements, /admin/career, /admin/experience,
/admin/blogs, /admin/ai/knowledge. Each supports GET (list), GET /:id, POST,
PUT /:id, DELETE /:id, PATCH /:id/visibility (body { isVisible }) and, except
blogs, PATCH /reorder (body { items: [ { id, order } ] }). Blogs use PATCH
/:id/status (body { status }) instead of reorder.
POST /admin/uploads (multipart fields: file, folder) and DELETE
/admin/uploads (body { publicId, resourceType })
GET, POST /admin/resumes; PATCH /admin/resumes/:id/activate; DELETE
/admin/resumes/:id
GET /admin/messages; GET /admin/messages/:id; PATCH
/admin/messages/:id/status; POST /admin/messages/:id/reply; DELETE
/admin/messages/:id
GET /admin/notifications; GET /admin/notifications/unread-count; PATCH
/admin/notifications/:id/read; PATCH /admin/notifications/read-all
GET /admin/analytics/summary?from&to; GET /admin/analytics/timeseries?
from&to&type&interval
GET /admin/activity-logs
GET /admin/content-versions?model&docId; GET /admin/content-versions/:id; GET
/admin/content-versions/compare?a&b; POST /admin/content-versions/:id/restore
POST /admin/ai/draft
Socket.IO (same origin as the API server; token sent in handshake
auth.token): server to client events notification:new,
notification:unreadCount, message:new. The client sends no events.
9. DATA SHAPES
Profile: fullName, headline, introduction, careerObjective, summary (LText),
location, languagesKnown, email, phone (only if showPhone), photo (asset),
socialLinks [ { platform, url, label } ]
Skill: name, category (frontend|backend|database|programming|tools|soft),
level 0-100, levelLabel, status (using|learning|mastered), icon
Project: title, shortDescription, description, features, caseStudy,
architecture (LText), slug, category, techStack, challenges [ { challenge,
solution } ], screenshots [asset], architectureImage, githubUrl, liveUrl,
Page 5 of 27
status, isFeatured, startDate, endDate
Education: level, institution, boardOrUniversity, course (LText), department,
startYear, endYear, grade, gradeType, achievements, description
Certificate: title (LText), issuer, issueDate, credentialId, verificationUrl,
image, file, category
Achievement: title, description (LText), type, date, organization, image
Career milestone: type, title, description (LText), progress, date,
targetDate
Experience: type, organization, role (LText), location, startDate, endDate,
isCurrent, responsibilities, technologies
Blog: title, excerpt, content (LText), slug, coverImage, category, tags,
publishedAt, readingTime (detail also has related)
Message: type, name, email, subject, message, company, status
(new|read|replied|archived), replies, createdAt
Notification: type, title, body, link, isRead, createD AT END CONTRACT
