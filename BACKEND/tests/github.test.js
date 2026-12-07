process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-github-secret';
process.env.GITHUB_TOKEN = 'test-github-token';

const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Settings = require('../models/Settings');
const githubService = require('../services/githubService');
const Admin = require('../models/Admin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const GithubConnection = require('../models/GithubConnection');
const Project = require('../models/Project');
const cacheService = require('../services/cacheService');

let mongo;
let authorization;
const originalFetch = global.fetch;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  const admin = await Admin.create({
    name: 'GitHub Admin',
    email: 'github-admin@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${jwt.sign(
    { sub: admin.id, role: admin.role },
    env.jwtAccessSecret,
  )}`;
}, 120000);

beforeEach(async () => {
  await Settings.deleteMany({});
  await GithubConnection.deleteMany({});
  await Project.deleteMany({});
  await Settings.create({ githubUsername: 'portfolio-user' });
  githubService.clearCache();
  global.fetch = jest.fn();
});

afterEach(() => {
  if (Date.now.mockRestore) Date.now.mockRestore();
});

afterAll(async () => {
  global.fetch = originalFetch;
  await mongoose.disconnect();
  await mongo.stop();
});

describe('GitHub integration', () => {
  test('maps repositories, excludes forks, and sends the required headers', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          name: 'portfolio',
          description: 'Portfolio app',
          language: 'JavaScript',
          stargazers_count: 7,
          forks_count: 2,
          html_url: 'https://github.com/portfolio-user/portfolio',
          updated_at: '2025-01-01T00:00:00Z',
          topics: ['portfolio', 'express'],
          fork: false,
        },
        {
          name: 'forked',
          description: null,
          language: null,
          stargazers_count: 0,
          forks_count: 0,
          html_url: 'https://github.com/portfolio-user/forked',
          updated_at: '2025-01-02T00:00:00Z',
          topics: [],
          fork: true,
        },
      ],
    });

    const response = await request(app).get('/api/github/repos');
    expect(response.status).toBe(200);
    expect(response.body.data.items).toEqual([{
      name: 'portfolio',
      description: 'Portfolio app',
      language: 'JavaScript',
      stars: 7,
      forks: 2,
      url: 'https://github.com/portfolio-user/portfolio',
      updatedAt: '2025-01-01T00:00:00Z',
      topics: ['portfolio', 'express'],
    }]);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.github.com/users/portfolio-user/repos?per_page=100&sort=updated',
      expect.objectContaining({
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'portfolio-online-backend',
          Authorization: 'Bearer test-github-token',
        },
        signal: expect.any(AbortSignal),
      }),
    );

    const includeForks = await request(app).get('/api/github/repos?includeForks=true');
    expect(includeForks.body.data.items).toHaveLength(2);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('serves expired repository cache when GitHub fails', async () => {
    let currentTime = 100000;
    jest.spyOn(Date, 'now').mockImplementation(() => currentTime);
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [{
        name: 'cached',
        description: null,
        language: 'TypeScript',
        stargazers_count: 3,
        forks_count: 1,
        html_url: 'https://github.com/portfolio-user/cached',
        updated_at: '2025-01-01T00:00:00Z',
        topics: [],
        fork: false,
      }],
    });
    const fresh = await request(app).get('/api/github/repos');
    expect(fresh.status).toBe(200);

    currentTime += 10 * 60 * 1000 + 1;
    global.fetch.mockRejectedValueOnce(new Error('GitHub unavailable'));
    const stale = await request(app).get('/api/github/repos');
    expect(stale.status).toBe(200);
    expect(stale.body.data.items[0].name).toBe('cached');
  });

  test('returns GITHUB_UNAVAILABLE if a request fails without a cache', async () => {
    global.fetch.mockRejectedValue(new Error('GitHub unavailable'));
    const response = await request(app).get('/api/github/profile');
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('GITHUB_UNAVAILABLE');
  });

  test('maps and caches the public GitHub profile', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        login: 'portfolio-user',
        avatar_url: 'https://avatars.githubusercontent.com/u/123',
        public_repos: 12,
        followers: 34,
        html_url: 'https://github.com/portfolio-user',
      }),
    });

    const response = await request(app).get('/api/github/profile');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      username: 'portfolio-user',
      avatarUrl: 'https://avatars.githubusercontent.com/u/123',
      publicRepos: 12,
      followers: 34,
      profileUrl: 'https://github.com/portfolio-user',
    });
    await request(app).get('/api/github/profile');
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('owner connection status and selection never expose the server token', async () => {
    const unauthorized = await request(app).get('/api/admin/github/connection');
    expect(unauthorized.status).toBe(401);

    const configure = await request(app)
      .put('/api/admin/github/connection')
      .set('Authorization', authorization)
      .send({ username: 'portfolio-user' });
    expect(configure.status).toBe(200);
    expect(configure.body.data).not.toHaveProperty('accessToken');
    expect(configure.body.data).not.toHaveProperty('token');
    expect(configure.body.data.username).toBe('portfolio-user');

    const selection = await request(app)
      .put('/api/admin/github/repos/selection')
      .set('Authorization', authorization)
      .send({ repositories: ['portfolio', 'portfolio'] });
    expect(selection.status).toBe(200);
    expect(selection.body.data.selectedRepositories).toEqual(['portfolio']);

    const status = await request(app)
      .get('/api/admin/github/connection')
      .set('Authorization', authorization);
    expect(status.status).toBe(200);
    expect(status.body.data.provider).toBe('github');
  });

  test('manual refresh and README preview use official API and record sync status', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => null },
        json: async () => [{
          name: 'portfolio',
          description: 'Portfolio app',
          language: 'JavaScript',
          stargazers_count: 7,
          forks_count: 2,
          html_url: 'https://github.com/portfolio-user/portfolio',
          updated_at: '2025-01-01T00:00:00Z',
          topics: ['portfolio'],
          fork: false,
          default_branch: 'main',
        }],
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => null },
        json: async () => ({
          name: 'README.md',
          content: Buffer.from('# Portfolio\n\nOfficial README preview').toString('base64'),
        }),
      });

    const refreshed = await request(app)
      .post('/api/admin/github/refresh')
      .set('Authorization', authorization);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.items).toHaveLength(1);

    const readme = await request(app)
      .get('/api/github/repos/portfolio-user/portfolio/readme-preview');
    expect(readme.status).toBe(200);
    expect(readme.body.data.preview).toContain('# Portfolio');

    const status = await GithubConnection.findOne({ singletonKey: 'github' });
    expect(status.status).toBe('connected');
    expect(status.lastSyncAt).toBeInstanceOf(Date);
  });

  test('rate-limit and timeout states map to stable provider errors', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      headers: {
        get: (name) => name === 'x-ratelimit-remaining'
          ? '0'
          : name === 'x-ratelimit-reset'
            ? String(Math.floor(Date.now() / 1000) + 60)
            : null,
      },
    });
    const rateLimited = await request(app)
      .get('/api/admin/github/repos')
      .set('Authorization', authorization);
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.body.error.code).toBe('GITHUB_RATE_LIMITED');

    global.fetch.mockRejectedValueOnce(Object.assign(
      new Error('aborted'),
      { name: 'AbortError' },
    ));
    const timeout = await request(app).get('/api/github/profile');
    expect([502, 503, 504]).toContain(timeout.status);
  });

  test('import creates a project once and workspace selectors are rejected', async () => {
    await cacheService.del('public:list:Project:');
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => null },
      json: async () => [{
        name: 'portfolio',
        description: 'Portfolio app',
        language: 'TypeScript',
        stargazers_count: 12,
        forks_count: 3,
        html_url: 'https://github.com/portfolio-user/portfolio',
        updated_at: '2025-01-01T00:00:00Z',
        topics: ['typescript'],
        fork: false,
      }],
    });

    const imported = await request(app)
      .post('/api/admin/github/repos/portfolio/import')
      .set('Authorization', authorization);
    expect(imported.status).toBe(201);
    expect(imported.body.data.item.githubUrl).toBe(
      'https://github.com/portfolio-user/portfolio',
    );
    expect(imported.body.data.item).toMatchObject({
      isVisible: false,
      publicationStatus: 'draft',
      publishedAt: null,
    });

    const hiddenFromPublicList = await request(app).get('/api/projects');
    expect(hiddenFromPublicList.status).toBe(200);
    expect(hiddenFromPublicList.body.data.items).toHaveLength(0);
    const hiddenPublicDetail = await request(app).get(
      `/api/projects/${imported.body.data.item.slug}`,
    );
    expect(hiddenPublicDetail.status).toBe(404);

    const publicationPath = `/api/admin/projects/${imported.body.data.item._id}/publication`;
    const unauthenticatedPublication = await request(app)
      .patch(publicationPath)
      .send({ publicationStatus: 'published' });
    expect(unauthenticatedPublication.status).toBe(401);

    const publishedButHidden = await request(app)
      .patch(publicationPath)
      .set('Authorization', authorization)
      .send({ publicationStatus: 'published' });
    expect(publishedButHidden.status).toBe(200);
    expect(publishedButHidden.body.data.item.isVisible).toBe(false);
    expect(publishedButHidden.body.data.item.publicationStatus).toBe('published');

    const stillHiddenFromPublic = await request(app).get('/api/projects');
    expect(stillHiddenFromPublic.body.data.items).toHaveLength(0);

    const madeVisible = await request(app)
      .patch(`/api/admin/projects/${imported.body.data.item._id}/visibility`)
      .set('Authorization', authorization)
      .send({ isVisible: true });
    expect(madeVisible.status).toBe(200);
    const publicAfterExplicitApproval = await request(app).get('/api/projects');
    expect(publicAfterExplicitApproval.body.data.items.map((item) => item.slug))
      .toContain(imported.body.data.item.slug);

    const duplicate = await request(app)
      .post('/api/admin/github/repos/portfolio/import')
      .set('Authorization', authorization);
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.imported).toBe(false);

    const tenantLeak = await request(app)
      .get('/api/admin/github/connection')
      .set('Authorization', authorization)
      .set('x-tenant-id', 'another-tenant');
    expect(tenantLeak.status).toBe(400);
    expect(tenantLeak.body.error.code).toBe('WORKSPACE_SELECTOR_NOT_ALLOWED');
  });
});
