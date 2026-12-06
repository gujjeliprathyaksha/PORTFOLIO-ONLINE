process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-analytics-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');

const app = require('../app');
const Admin = require('../models/Admin');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const Blog = require('../models/Blog');
const Project = require('../models/Project');
const tokenService = require('../services/tokenService');
const analyticsRateLimiter = require('../middleware/analyticsRateLimiter');

const testIp = '198.51.100.5';
let mongo;
let admin;
let accessToken;

function createEvent(type, day, target = '') {
  return {
    type,
    target,
    day,
    createdAt: new Date(`${day}T12:00:00.000Z`),
  };
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  analyticsRateLimiter.resetKey(testIp);
  await Promise.all([
    Admin.deleteMany({}),
    AnalyticsEvent.deleteMany({}),
    Blog.deleteMany({}),
    Project.deleteMany({}),
  ]);
  admin = await Admin.create({
    name: 'Analytics Admin',
    email: 'analytics@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  accessToken = tokenService.signAccessToken(admin);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('privacy-conscious analytics', () => {
  test('deduplicates stable event IDs and scopes events to the single-owner workspace', async () => {
    const first = await request(app)
      .post('/api/analytics/track')
      .set('X-Forwarded-For', testIp)
      .set('X-Analytics-Event-ID', 'page-home-1')
      .send({ type: 'page_view', target: 'home' });
    const duplicate = await request(app)
      .post('/api/analytics/track')
      .set('X-Forwarded-For', testIp)
      .set('X-Analytics-Event-ID', 'page-home-1')
      .send({ type: 'page_view', target: 'home' });
    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(201);
    const events = await AnalyticsEvent.find({ workspaceId: 'single-owner' });
    expect(events).toHaveLength(1);
  });

  test('tracks valid public events without storing visitor identifiers', async () => {
    const response = await request(app)
      .post('/api/analytics/track')
      .set('X-Forwarded-For', testIp)
      .set('User-Agent', 'test-agent')
      .set('Referer', 'https://portfolio.example.com/projects/one')
      .send({ type: 'project_view', target: 'one', section: 'case-study' });

    expect(response.status).toBe(201);
    const event = await AnalyticsEvent.findOne({});
    expect(event).toEqual(expect.objectContaining({
      type: 'project_view',
      target: 'one',
      section: 'case-study',
      referrerHost: 'portfolio.example.com',
    }));
    expect(event.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(event.toObject()).not.toHaveProperty('ip');
    expect(event.toObject()).not.toHaveProperty('userAgent');
  });

  test('rejects server-only analytics types on the public endpoint', async () => {
    for (const type of ['contact_submit', 'ai_chat']) {
      const response = await request(app)
        .post('/api/analytics/track')
        .set('X-Forwarded-For', testIp)
        .send({ type });
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_ANALYTICS_TYPE');
    }
    expect(await AnalyticsEvent.countDocuments({})).toBe(0);
  });

  test('summary aggregates event totals and resolves project/blog titles', async () => {
    await Project.create({
      title: { en: 'Project Alpha' },
      slug: 'project-alpha',
      category: 'web',
      status: 'completed',
    });
    await Blog.create({
      title: { en: 'Blog Alpha' },
      content: { en: 'A short article.' },
      slug: 'blog-alpha',
      category: 'engineering',
      status: 'published',
      publishedAt: new Date('2026-12-02T12:00:00.000Z'),
    });
    await AnalyticsEvent.create([
      createEvent('page_view', '2026-12-01'),
      createEvent('page_view', '2026-12-02'),
      createEvent('project_view', '2026-12-02', 'project-alpha'),
      createEvent('project_view', '2026-12-03', 'project-alpha'),
      createEvent('project_view', '2026-12-03', 'project-alpha'),
      createEvent('blog_view', '2026-12-03', 'blog-alpha'),
      createEvent('linkedin_click', '2026-12-03'),
      createEvent('page_view', '2026-11-30'),
    ]);

    const response = await request(app)
      .get('/api/admin/analytics/summary?from=2026-12-01&to=2026-12-05')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.totals).toEqual(expect.objectContaining({
      page_view: 2,
      project_view: 3,
      blog_view: 1,
      linkedin_click: 1,
      resume_download: 0,
      contact_submit: 0,
      ai_chat: 0,
    }));
    expect(response.body.data.topProjects[0]).toEqual({
      slug: 'project-alpha',
      title: 'Project Alpha',
      views: 3,
    });
    expect(response.body.data.topBlogs[0]).toEqual({
      slug: 'blog-alpha',
      title: 'Blog Alpha',
      views: 1,
    });
  });

  test('fills missing time-series days with zero and supports monthly intervals', async () => {
    await AnalyticsEvent.create([
      createEvent('page_view', '2026-12-01'),
      createEvent('page_view', '2026-12-03'),
      createEvent('blog_view', '2026-12-03'),
    ]);

    const daily = await request(app)
      .get('/api/admin/analytics/timeseries?from=2026-12-01&to=2026-12-04&type=page_view')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(daily.status).toBe(200);
    expect(daily.body.data).toEqual([
      { date: '2026-12-01', count: 1 },
      { date: '2026-12-02', count: 0 },
      { date: '2026-12-03', count: 1 },
      { date: '2026-12-04', count: 0 },
    ]);

    const monthly = await request(app)
      .get('/api/admin/analytics/timeseries?from=2026-11-30&to=2026-12-03&interval=month')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(monthly.body.data).toEqual([
      { date: '2026-11', count: 0 },
      { date: '2026-12', count: 3 },
    ]);
  });

  test('rejects ranges longer than 366 days and requires admin access', async () => {
    const unauthorized = await request(app).get('/api/admin/analytics/summary');
    expect(unauthorized.status).toBe(401);

    const tooLong = await request(app)
      .get('/api/admin/analytics/summary?from=2024-01-01&to=2025-02-01')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('limits public tracking to 60 events per minute per IP', async () => {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const response = await request(app)
        .post('/api/analytics/track')
        .set('X-Forwarded-For', testIp)
        .send({ type: 'page_view' });
      expect(response.status).toBe(201);
    }

    const limited = await request(app)
      .post('/api/analytics/track')
      .set('X-Forwarded-For', testIp)
      .send({ type: 'page_view' });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
  });
});
