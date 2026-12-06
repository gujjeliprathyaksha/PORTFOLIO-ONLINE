# Team Workflow

1. Read the API contract and implementation status before starting a phase.
2. Keep route handlers thin: validate input, delegate work to services, and
   return the shared response envelope.
3. Use `ApiError` for expected failures and `asyncHandler` for asynchronous
   Express handlers.
4. Add or update focused tests alongside each feature.
5. Run `npm test` (including the coverage threshold) and `npm run lint` from
   `backend/` before handing off work. Production dependency changes also run
   `npm audit --omit=dev`.
6. Never commit `.env` files, credentials, or generated dependency directories.
7. Build later admin CRUD modules with `utils/crudFactory.js`; register
   `/reorder` before any `/:id` route and snapshot the previous document before
   every update or delete.
8. Keep the OpenAPI inventory in sync with `docs/API_CONTRACT.md`; the
   contract parity and unauthenticated-admin route audits run in Jest.
