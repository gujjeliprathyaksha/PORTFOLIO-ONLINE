process.env.NODE_ENV = 'test';
process.env.ENABLE_SWAGGER = 'true';
delete process.env.REDIS_URL;

const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const app = require('../app');
const openapi = require('../../docs/openapi');

describe('OpenAPI documentation', () => {
  test('documents every method and path in the API contract', () => {
    const contract = fs.readFileSync(
      path.join(__dirname, '..', '..', 'docs', 'API_CONTRACT.md'),
      'utf8',
    );
    const contractEndpoints = [...contract.matchAll(
      /^\| (GET|POST|PATCH|PUT|DELETE) \| `\/api([^`]*)` \|/gm,
    )].map(([, method, endpointPath]) => ({
      method: method.toLowerCase(),
      path: endpointPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}'),
    }));
    contractEndpoints.push({ method: 'get', path: '/health' });

    for (const endpoint of contractEndpoints) {
      expect(openapi.paths[endpoint.path]).toHaveProperty(endpoint.method);
    }
  });

  test('serves Swagger UI when enabled', async () => {
    const response = await request(app).get('/api/docs/').redirects(1);
    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });

  test('does not mount Swagger UI when explicitly disabled', async () => {
    const previous = process.env.ENABLE_SWAGGER;
    process.env.ENABLE_SWAGGER = 'false';
    try {
      jest.resetModules();
      const disabledApp = require('../app');
      const response = await request(disabledApp).get('/api/docs/');
      expect(response.status).toBe(404);
    } finally {
      process.env.ENABLE_SWAGGER = previous;
    }
  });
});
