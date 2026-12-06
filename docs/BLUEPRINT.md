# Backend Blueprint

The backend is an Express 4 application separated from its HTTP server:

- `backend/app.js` composes middleware and routes and exports the Express app.
- `backend/server.js` connects to MongoDB, starts the HTTP listener, and handles
  graceful shutdown. This separation allows Supertest to exercise the app
  without opening a network port and leaves the HTTP server ready for Socket.IO.
- `backend/config/env.js` loads dotenv configuration and validates required
  deployment settings once.
- Security middleware applies Helmet, an exact CORS allow-list, request limits,
  Mongo operator sanitization, and HPP before API routes. Admin routers require
  authentication and the initial-password gate.
- `backend/services/cacheService.js` uses bounded in-memory storage by default
  and optional Redis when `REDIS_URL` is configured. Admin writes invalidate
  related public-list and assistant-context cache keys.
- Swagger UI is available from `/api/docs` when `ENABLE_SWAGGER` is enabled;
  the OpenAPI inventory is maintained in `docs/openapi.js`.
- Controllers, routes, middleware, services, validators, models, sockets, and
  utilities have dedicated directories for later feature phases.

All route responses follow [`API_CONTRACT.md`](./API_CONTRACT.md). The health
route is the foundation-level endpoint; feature routes should be mounted under
`/api` and use the shared response and error helpers.
