# Portfolio Online Backend

Express 4 API for the portfolio. It requires Node.js 20 or newer and MongoDB.
The app is exported separately from the HTTP server so route tests can run
without opening a port.

## Local development

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and
   `JWT_ACCESS_SECRET`. See [`../docs/ENVIRONMENT_SETUP.md`](../docs/ENVIRONMENT_SETUP.md)
   for optional service configuration and security notes.
2. Install dependencies and start the API:

   ```powershell
   npm install
   npm run dev
   ```

3. Check `GET http://localhost:5000/api/health`. Swagger UI is served from
   `http://localhost:5000/api/docs` in development by default.
4. Create the initial superadmin with `npm run seed:admin` after setting
   `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD`.

The backend runs without Redis. Set `REDIS_URL` to opt into Redis-backed
caching; connection errors fall back to bounded process-local memory.

## Commands

```powershell
npm test
npm run lint
npm audit --omit=dev
npm start
```

Tests use `mongodb-memory-server` and need no external database or Redis. CI
runs install, lint, and tests for pull requests.

## API and data

- The API contract is in [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md).
- OpenAPI is authored in [`../docs/openapi.js`](../docs/openapi.js).
- Database collections and indexes are listed in
  [`../docs/DATABASE_SCHEMA.md`](../docs/DATABASE_SCHEMA.md).
- Local and production environment setup is in
  [`../docs/ENVIRONMENT_SETUP.md`](../docs/ENVIRONMENT_SETUP.md).
