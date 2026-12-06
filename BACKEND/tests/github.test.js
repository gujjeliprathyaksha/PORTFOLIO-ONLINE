process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-github-secret';
process.env.GITHUB_TOKEN = 'test-github-token';

const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Settings = require('../models/Settings');
const githubService = require('../services/githubService');

let mongo;
const originalFetch = global.fetch;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  await Settings.deleteMany({});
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
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'portfolio-online-backend',
          Authorization: 'Bearer test-github-token',
        },
      },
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
});
