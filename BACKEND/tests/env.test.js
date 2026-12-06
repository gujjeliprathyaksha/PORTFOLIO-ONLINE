const path = require('node:path');
const { spawnSync } = require('node:child_process');

const backendPath = path.join(__dirname, '..');

function readEnvironment(overrides) {
  const childEnv = {
    ...process.env,
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://127.0.0.1/portfolio',
    JWT_ACCESS_SECRET: 'test-secret',
    CORS_ORIGINS: 'https://portfolio.example',
    ...overrides,
  };
  if (!Object.prototype.hasOwnProperty.call(overrides, 'ENABLE_SWAGGER')) {
    delete childEnv.ENABLE_SWAGGER;
  }

  return spawnSync(
    process.execPath,
    ['-e', "process.stdout.write(String(require('./config/env').enableSwagger))"],
    {
      cwd: backendPath,
      encoding: 'utf8',
      env: childEnv,
    },
  );
}

describe('environment configuration', () => {
  test('rejects wildcard and malformed production CORS origins', () => {
    const wildcard = readEnvironment({ CORS_ORIGINS: '*' });
    expect(wildcard.status).toBe(1);
    expect(wildcard.stderr).toContain('CORS_ORIGINS must not contain a wildcard');

    const pathOrigin = readEnvironment({ CORS_ORIGINS: 'https://portfolio.example/path' });
    expect(pathOrigin.status).toBe(1);
    expect(pathOrigin.stderr).toContain('CORS_ORIGINS contains an invalid origin');
  });

  test('disables Swagger by default in production', () => {
    const result = readEnvironment({});
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('false');
  });
});
