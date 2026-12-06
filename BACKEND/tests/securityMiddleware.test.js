process.env.NODE_ENV = 'test';
process.env.CORS_ORIGINS = 'https://allowed.example';
delete process.env.REDIS_URL;

const request = require('supertest');
const app = require('../app');
const globalRateLimiter = require('../middleware/globalRateLimiter');

describe('global security middleware', () => {
  test('CORS allows only configured origins with credentials', async () => {
    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://allowed.example');
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('https://allowed.example');
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const rejected = await request(app)
      .get('/api/health')
      .set('Origin', 'https://unlisted.example');
    expect(rejected.status).toBe(403);
    expect(rejected.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('limits clients to 300 requests per 15 minutes', async () => {
    const address = '192.0.2.11';
    globalRateLimiter.resetKey(address);

    let response;
    for (let count = 0; count < 301; count += 1) {
      response = await request(app)
        .get('/api/health')
        .set('X-Forwarded-For', address);
      if (count < 300) expect(response.status).toBe(200);
    }

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
  }, 30000);
});
