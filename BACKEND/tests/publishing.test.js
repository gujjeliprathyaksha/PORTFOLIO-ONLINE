process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'publishing-test-secret';
process.env.CLIENT_URL = 'https://portfolio.example';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Settings = require('../models/Settings');
const Project = require('../models/Project');
const Blog = require('../models/Blog');
const Service = require('../models/Service');
const tokenService = require('../services/tokenService');

let mongo;
let authorization;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  const admin = await Admin.create({
    name: 'Publishing Admin',
    email: 'publishing@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${tokenService.signAccessToken(admin)}`;
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Settings.deleteMany({}),
    Project.deleteMany({}),
    Blog.deleteMany({}),
    Service.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('publishing SEO and themes', () => {
  test('validates theme and metadata while public settings omit private fields', async () => {
    const invalid = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', authorization)
      .send({
        theme: { defaultMode: 'dark', accentColor: 'javascript', radius: 'large' },
      });
    expect(invalid.status).toBe(400);

    const updated = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', authorization)
      .send({
        theme: {
          defaultMode: 'dark',
          accentColor: '#7c3aed',
          fontFamily: 'sans',
          radius: 'large',
        },
        publishing: { robotsIndex: true, sitemapEnabled: true },
        seo: {
          title: { en: 'Portfolio Owner' },
          description: { en: 'Software portfolio' },
          socialImageUrl: 'https://portfolio.example/image.png',
        },
        contact: { notificationEmail: 'private@example.com' },
        aiSettings: { extraInstructions: 'Private instructions' },
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.settings.theme.radius).toBe('large');

    const publicSettings = await request(app).get('/api/settings/public');
    expect(publicSettings.status).toBe(200);
    expect(publicSettings.body.data.settings).not.toHaveProperty('contact');
    expect(publicSettings.body.data.settings).not.toHaveProperty('aiSettings.extraInstructions');
    expect(publicSettings.body.data.settings.seo.title.en).toBe('Portfolio Owner');
  });

  test('unpublished projects blogs and services stay out of public routes and sitemap', async () => {
    await Settings.create({
      singletonKey: 'site',
      publishing: { robotsIndex: true, sitemapEnabled: true },
    });
    await Project.create({
      title: { en: 'Unpublished Project' },
      slug: 'unpublished-project',
      category: 'web',
      status: 'completed',
      isVisible: true,
      publicationStatus: 'draft',
    });
    await Blog.create({
      title: { en: 'Scheduled Blog' },
      content: { en: 'Future article.' },
      slug: 'scheduled-blog',
      category: 'engineering',
      status: 'draft',
    });
    await Service.create({
      title: { en: 'Hidden Service' },
      slug: 'hidden-service',
      status: 'draft',
      isVisible: true,
    });

    expect((await request(app).get('/api/projects/unpublished-project')).status).toBe(404);
    const draftSearch = await request(app).get('/api/projects?search=Unpublished');
    expect(draftSearch.status).toBe(200);
    expect(draftSearch.body.data.items).toHaveLength(0);
    expect((await request(app).get('/api/blogs/scheduled-blog')).status).toBe(404);
    expect((await request(app).get('/api/services/hidden-service')).status).toBe(404);

    const sitemap = await request(app).get('/sitemap.xml');
    expect(sitemap.status).toBe(200);
    expect(sitemap.text).not.toContain('unpublished-project');
    expect(sitemap.text).not.toContain('scheduled-blog');
    expect(sitemap.text).not.toContain('hidden-service');
  });

  test('slug collisions preserve existing public slug rules', async () => {
    const first = await request(app)
      .post('/api/admin/services')
      .set('Authorization', authorization)
      .send({ title: { en: 'Platform Engineering' }, status: 'published' });
    const second = await request(app)
      .post('/api/admin/services')
      .set('Authorization', authorization)
      .send({ title: { en: 'Platform Engineering' }, status: 'published' });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.data.item.slug).toBe('platform-engineering');
    expect(second.body.data.item.slug).toBe('platform-engineering-2');

    const tenantLeak = await request(app)
      .post('/api/admin/services')
      .set('Authorization', authorization)
      .set('x-tenant-id', 'other')
      .send({ title: { en: 'Tenant selector test' } });
    expect(tenantLeak.status).toBe(400);
  });

  test('robots honors publish indexing and custom domains remain unsupported', async () => {
    await Settings.create({
      singletonKey: 'site',
      publishing: { robotsIndex: false, sitemapEnabled: false },
    });
    const robots = await request(app).get('/robots.txt');
    expect(robots.status).toBe(200);
    expect(robots.text).toContain('Disallow: /');

    const tenantLeak = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', authorization)
      .set('x-workspace-id', 'other')
      .send({ publishing: { robotsIndex: true } });
    expect(tenantLeak.status).toBe(400);

    expect((await request(app).put('/api/admin/settings')
      .set('Authorization', authorization)
      .send({ customDomain: 'portfolio.example' })).status).toBe(400);
  });
});
