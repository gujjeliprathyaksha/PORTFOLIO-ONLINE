process.env.NODE_ENV = 'test';

const express = require('express');
const request = require('supertest');
const app = require('../app');
const ApiError = require('../utils/ApiError');
const errorHandler = require('../middleware/errorHandler');

describe('API foundation', () => {
  test('health returns the success envelope and database state', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual(expect.objectContaining({
      status: 'ok',
      uptime: expect.any(Number),
      database: expect.objectContaining({
        state: expect.any(String),
        connected: expect.any(Boolean),
      }),
    }));
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  test('unknown route returns a 404 error envelope', async () => {
    const response = await request(app).get('/api/missing');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found: GET /api/missing',
      },
    });
  });

  test('error handler converts an ApiError to the error envelope', async () => {
    const testApp = express();
    testApp.get('/failure', (_req, _res, next) => {
      next(new ApiError(422, 'TEST_FAILURE', 'A test error'));
    });
    testApp.use(errorHandler);

    const response = await request(testApp).get('/failure');

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'TEST_FAILURE',
        message: 'A test error',
      },
    });
  });

  test('unknown errors never expose stack traces', async () => {
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const testApp = express();
    testApp.get('/failure', () => {
      throw new Error('private failure');
    });
    testApp.use(errorHandler);

    const response = await request(testApp).get('/failure');

    expect(response.status).toBe(500);
    expect(response.body.error).not.toHaveProperty('stack');
    expect(JSON.stringify(response.body)).not.toContain('private failure');
    logError.mockRestore();
  });

  test('rejects JSON bodies larger than 100 KB with a 413 envelope', async () => {
    const response = await request(app)
      .post('/api/contact')
      .send({ message: 'x'.repeat(101 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  test('returns a validation envelope for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/contact')
      .set('Content-Type', 'application/json')
      .send('{"message":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
