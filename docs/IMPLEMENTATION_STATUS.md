# Implementation Status

## Phase B-0: Repository, configuration, and base server

- [x] Separate Express app and HTTP server
- [x] Environment loading and required-variable validation
- [x] Shared success, async, and error utilities
- [x] Central error and not-found handlers
- [x] `/api/health` endpoint with process and MongoDB state
- [x] Supertest foundation tests

## Phase B-1: Authentication and admin accounts

- [x] Seed-only first superadmin; no public registration
- [x] Login, lockout, refresh rotation/reuse detection, logout, and access-token checks
- [x] Password reset, password change, and temporary-password enforcement
- [x] Admin role/status management, request validation, and rate limits
- [x] Activity logging and authentication integration tests

## Phase B-2: Settings, translations, profile, skills, and snapshots

- [x] Reusable CRUD factory with visibility and reorder handlers
- [x] Profile and settings singleton endpoints with safe public projections
- [x] Validated, sanitized translation merge endpoints
- [x] Skill public/admin routes with hidden-item filtering
- [x] Version snapshots with per-document history capped at 20
- [x] Content integration tests

## Phase B-3: Uploads, projects, and GitHub integration

- [x] Cloudinary uploads with MIME/signature checks and size limits
- [x] Asset deletion and best-effort replacement/deletion cleanup
- [x] Project CRUD, immutable unique slugs, public search/detail, and visibility
- [x] GitHub repositories/profile endpoints with cache and stale fallback
- [x] B-3 integration and service tests

## Phase B-4: Education, certificates, and achievements

- [x] Education CRUD with year validation and timeline ordering
- [x] Certificate CRUD with date validation, search, and optional assets
- [x] Achievement CRUD with type filtering and date ordering
- [x] Public visibility filtering, version snapshots, and asset cleanup hooks
- [x] B-4 integration and validation tests

## Phase B-5: Career journey and experience

- [x] Career milestone CRUD, progress/target-date validation, and type filter
- [x] Experience CRUD with current-position and date-range rules
- [x] Public visibility filtering and timeline sorting
- [x] B-5 integration and validation tests

## Phase B-6: Resume and blog

- [x] Resume version upload, activation, active-delete protection, and public metadata
- [x] PDF generator with saved portfolio data, templates, and contact visibility
- [x] Blog CRUD, publishing controls, search/filter, related posts, and reading time
- [x] B-6 integration and PDF response tests

## Phase B-7: Contact and notifications

- [x] Validated public contact submission with HTML stripping, honeypot, and IP rate limit
- [x] Message inbox with filters, pagination, explicit status updates, and plain-text replies
- [x] Notification creation, listing, unread count, and read-state endpoints
- [x] Owner email notification with honest reply-delivery error handling
- [x] B-7 integration tests and environment guidance

## Phase B-8: Real-time notifications

- [x] Socket.IO HTTP server integration with matching CORS settings
- [x] Access-token authenticated admin connections and room membership
- [x] Live notification, unread-count, and new-message events
- [x] Socket authentication and contact-event integration tests

## Phase B-9: AI features with Google Gemini

- [x] Gemini REST provider with server-only key, configured model, and request timeout
- [x] Cached visible portfolio context and multilingual assistant/project endpoints
- [x] Validated JSON career guidance and admin-only non-persisting draft assistant
- [x] AI knowledge CRUD and public request rate limiting
- [x] Mocked provider, safety, and endpoint integration tests

## Phase B-10: Analytics, content history, and activity logs

- [x] Privacy-conscious analytics events, server-side contact/chat tracking, and retention
- [x] Admin aggregate summaries and zero-filled daily/monthly time series
- [x] Registered-model version list, detail, compare, and safe restore APIs
- [x] Paginated/filterable admin activity log API
- [x] B-10 analytics and admin data integration tests

## Phase B-11: Security, Swagger, caching, and quality gates

- [x] Strict CORS allow-list, global rate limit, body-size errors, and production-safe error envelopes
- [x] Automated unauthenticated route audit for every `/api/admin` endpoint
- [x] Swagger UI with a hand-written OpenAPI inventory checked against the API contract
- [x] Optional Redis cache with bounded in-memory fallback and write invalidation
- [x] Coverage threshold, ESLint, production dependency audit, and pull-request CI
- [x] Complete collection/index, environment, and local backend setup documentation

## Phase B-12: Render and MongoDB Atlas deployment

- [x] Added the Atlas/Render deployment guide and production verification checklist
- [x] Verified production refresh cookies use `SameSite=None; Secure` behind the trusted proxy
- [x] Seeded superadmins are required to change the initial password at first login
- [ ] Atlas cluster and Render web service provisioned and deployed
- [ ] Production health, auth, public list, image upload, contact, Socket.IO, AI, and resume PDF checks

Production verification is **pending**: no deployed Render URL or Vercel origin
has been provided, and no production requests have been made. Do not treat
Phase B-12 acceptance as complete until the checklist in `DEPLOYMENT.md` has
been run against the live service and actual results recorded here.

## Phase B-13: Connected accounts and digital identity foundation

- [x] Manual profile links for supported social, developer, and custom platforms
- [x] Admin CRUD, filtering, search, ordering, and multiple links per platform
- [x] Private-by-default links with explicit public approval and discoverability checks
- [x] Safe public DTOs with unavailable sync/statistics represented as `null`
- [x] Reusable, non-persisting AI drafts for identity review, headlines, branding, and skill highlights
- [ ] Per-account OAuth, provider synchronization, and social metrics; requires approved provider apps, credentials, and token-storage design
- [x] Superadmin-only workspace-owner provisioning with separate Workspace metadata and authenticated owner scoping
- [x] Workspace owners are denied access to legacy `/api/admin/*` data routes; no legacy records or indexes are changed
- [x] Workspace-scoped profile, settings, project, skill, education, experience, certificate, achievement, social-account, resume-version, and asset CRUD
- [x] Explicit workspace publication and a separate public tenant portfolio read that only queries workspace-scoped collections
- [x] Private-by-default workspace content, explicit visibility actions, signed authenticated assets, and owner/workspace checks
- [x] Manual per-workspace GitHub username linking and private-draft repository imports; no OAuth or private-repository access is claimed
- [x] Legacy content collections, records, indexes, and public routes remain unchanged and are not queried by tenant portfolio APIs
- [ ] Connected Accounts frontend; owned by F-2 and must consume the documented contract

## Phase B-14: Workspace-scoped content and publishing

- [x] Separate workspace content collections with immutable authenticated owner/workspace references
- [x] Tenant-scoped CRUD, reorder, visibility, resume activation, and publication operations
- [x] Tenant-scoped project slug and active-resume constraints; legacy constraints remain untouched
- [x] Authenticated workspace asset registry and short-lived private Cloudinary delivery
- [x] Public portfolio DTO filtering for unpublished, hidden, private, non-discoverable, and legacy data
- [x] Two-owner isolation, private asset/resume, GitHub draft import, and legacy separation tests
- [x] Unique public portfolio slugs, explicit owner slug updates, and slug-only public portfolio lookup
- [x] Workspace dashboard counts, profile completion, recent tenant content/uploads, and public URL
- [x] Workspace contact submissions, honeypot/rate limit, owner-only inbox, status, reply, and delete
- [x] Profile photo replacement/removal, extension/signature validation, generated asset names, and private storage keys
- [x] Rich tenant profile/about, navigation, skill-project links, education documents, experience achievements, and achievement verification fields
- [ ] Frontend integration with the workspace API contract; F-2-owned
- [ ] Production Cloudinary authenticated-delivery configuration and deployment verification
