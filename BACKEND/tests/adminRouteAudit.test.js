process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../app');

function decodeMountPath(layer) {
  return layer.regexp.source
    .replace(/\\\//g, '/')
    .replace(/^\^/, '')
    .replace(/\/\?\(\?=\/\|\$\)$/, '');
}

function adminEndpoints() {
  return app._router.stack.flatMap((mount) => {
    if (!mount.handle || !Array.isArray(mount.handle.stack)) return [];
    const prefix = decodeMountPath(mount);
    if (!prefix.startsWith('/api/admin')) return [];

    return mount.handle.stack.flatMap((layer) => {
      if (!layer.route) return [];
      const routePath = Array.isArray(layer.route.path)
        ? layer.route.path[0]
        : layer.route.path;
      const path = `${prefix}${routePath === '/' ? '' : routePath}`;
      return Object.keys(layer.route.methods)
        .filter((method) => method !== 'head' && method !== '_all')
        .map((method) => ({
          method,
          path: path.replace(/:id\b/g, '507f1f77bcf86cd799439011')
            .replace(/:lang\b/g, 'en')
            .replace(/:slug\b/g, 'test-slug'),
        }));
    });
  });
}

describe('admin route authorization audit', () => {
  test('every registered /api/admin route rejects requests without a token', async () => {
    const routes = adminEndpoints();
    expect(routes.length).toBeGreaterThan(0);

    for (const { method, path } of routes) {
      const response = await request(app)[method](path);
      expect({
        method: method.toUpperCase(),
        path,
        status: response.status,
        body: response.body,
      }).toEqual(expect.objectContaining({ status: 401 }));
    }
  });

  test('rejects client-supplied workspace selectors on owner operations', async () => {
    const cases = [
      ['get', '/api/admin/profile', null, { tenantId: 'other-workspace' }],
      ['patch', '/api/admin/profile', { tenantId: 'other-workspace' }, null],
      ['delete', '/api/admin/projects/507f1f77bcf86cd799439011', { tenantId: 'other-workspace' }, null],
      ['post', '/api/admin/uploads', { tenantId: 'other-workspace' }, null],
      ['get', '/api/resume/generate', null, { tenantId: 'other-workspace' }],
    ];

    for (const [method, path, body, query] of cases) {
      let call = request(app)[method](path);
      if (query) call = call.query(query);
      if (body) call = call.send(body);
      const response = await call;
      expect({
        method,
        path,
        status: response.status,
        code: response.body.error && response.body.error.code,
      }).toEqual(expect.objectContaining({
        status: 400,
        code: 'WORKSPACE_SELECTOR_NOT_ALLOWED',
      }));
    }
  });
});
