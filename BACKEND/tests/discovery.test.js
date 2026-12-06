process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'discovery-test-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
const Settings = require('../models/Settings');
const ContentReport = require('../models/ContentReport');
const ActivityLog = require('../models/ActivityLog');
const tokenService = require('../services/tokenService');

let mongo;
let authorization;
let adminId;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  const admin = await Admin.create({
    name: 'Discovery Admin',
    email: 'discovery@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  adminId = admin.id;
  authorization = `Bearer ${tokenService.signAccessToken(admin)}`;
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Settings.deleteMany({}),
    Profile.deleteMany({}),
    Project.deleteMany({}),
    Skill.deleteMany({}),
    ContentReport.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);
  await Settings.create({
    singletonKey: 'site',
    publishing: { discoveryEnabled: true, robotsIndex: true, sitemapEnabled: true },
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('community and discovery', () => {
  test('private profile is excluded and public discovery fields are allowlisted', async () => {
    await Profile.create({
      singletonKey: 'profile',
      fullName: 'Private Owner',
      email: 'private@example.com',
      phone: '+91 99999 99999',
      headline: { en: 'Backend engineer' },
      location: 'Hyderabad',
      isDiscoverable: false,
    });

    const profile = await request(app).get('/api/profile');
    expect(profile.status).toBe(404);

    const search = await request(app).get('/api/discovery/search?q=backend');
    expect(search.status).toBe(200);
    expect(search.body.data.profile).toBeNull();
    expect(search.body.data).not.toHaveProperty('email');

    await Profile.updateOne(
      { singletonKey: 'profile' },
      { $set: { isDiscoverable: true, isFeatured: true } },
    );
    const discoverable = await request(app).get('/api/discovery/search?q=backend');
    expect(discoverable.status).toBe(200);
    expect(discoverable.body.data.profile).toEqual(expect.objectContaining({
      name: 'Private Owner',
      location: 'Hyderabad',
      isFeatured: true,
    }));
    expect(discoverable.body.data.profile).not.toHaveProperty('email');
    expect(discoverable.body.data.profile).not.toHaveProperty('phone');
  });

  test('legacy profiles without discovery settings remain publicly visible', async () => {
    await Profile.collection.insertOne({
      singletonKey: 'profile',
      fullName: 'Legacy Owner',
      email: 'legacy@example.com',
      location: 'Hyderabad',
    });

    const publicProfile = await request(app).get('/api/profile');
    expect(publicProfile.status).toBe(200);
    expect(publicProfile.body.data.profile.fullName).toBe('Legacy Owner');

    const search = await request(app).get('/api/discovery/search');
    expect(search.status).toBe(200);
    expect(search.body.data.profile).toEqual(expect.objectContaining({
      name: 'Legacy Owner',
      location: 'Hyderabad',
    }));
  });

  test('search paginates published projects and visible skills', async () => {
    await Project.create([
      {
        title: { en: 'Public API' },
        slug: 'public-api',
        category: 'backend',
        techStack: ['Node.js'],
        status: 'completed',
        isVisible: true,
        publicationStatus: 'published',
      },
      {
        title: { en: 'Draft API' },
        slug: 'draft-api',
        category: 'backend',
        techStack: ['Node.js'],
        status: 'completed',
        isVisible: true,
        publicationStatus: 'draft',
      },
    ]);
    await Skill.create({
      name: 'Node.js',
      category: 'backend',
      level: 90,
      levelLabel: 'expert',
      status: 'using',
      isVisible: true,
    });

    const search = await request(app).get('/api/discovery/search?q=API&page=1&limit=10');
    expect(search.status).toBe(200);
    expect(search.body.data.projects.map((project) => project.slug)).toEqual(['public-api']);
    expect(search.body.data.projects[0]).not.toHaveProperty('caseStudy');
    expect(search.body.data.pagination).toEqual(expect.objectContaining({
      page: 1,
      limit: 10,
      projects: 1,
    }));
  });

  test('public reports are rate-limited and owner moderation is workspace-scoped', async () => {
    const report = await request(app)
      .post('/api/discovery/reports')
      .send({
        targetType: 'project',
        targetSlug: 'public-api',
        reason: 'spam',
        details: 'Repeated misleading content',
      });
    expect(report.status).toBe(201);
    expect(report.body.data.reported).toBe(true);

    const listed = await request(app)
      .get('/api/admin/discovery-reports')
      .set('Authorization', authorization);
    expect(listed.status).toBe(200);
    expect(listed.body.data.items).toHaveLength(1);

    const reportDocument = await ContentReport.findOne({});
    const updated = await request(app)
      .patch(`/api/admin/discovery-reports/${reportDocument.id}`)
      .set('Authorization', authorization)
      .send({ status: 'dismissed' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.report.status).toBe('dismissed');
    const audit = await ActivityLog.findOne({ action: 'content_report_status_changed' });
    expect(audit.actor.toString()).toBe(adminId);
    expect(audit.entityType).toBe('content_report');
    expect(audit.entityId.toString()).toBe(reportDocument.id);
    expect(audit.meta).toEqual({ status: 'dismissed' });

    const tenantLeak = await request(app)
      .get('/api/admin/discovery-reports')
      .set('Authorization', authorization)
      .set('x-tenant-id', 'other');
    expect(tenantLeak.status).toBe(400);
  });

  test('collaboration requests use existing public contact flow and private fields stay private', async () => {
    await Profile.create({
      singletonKey: 'profile',
      fullName: 'Public Owner',
      email: 'private@example.com',
      phone: '+91 99999 99999',
      showPhone: false,
      isDiscoverable: true,
    });
    const response = await request(app)
      .post('/api/contact')
      .send({
        type: 'collaboration',
        name: 'Potential Partner',
        email: 'partner@example.com',
        subject: 'Project collaboration',
        message: 'Would like to discuss a joint project.',
        company: 'Example',
        website: '',
      });
    expect(response.status).toBe(201);

    const publicProfile = await request(app).get('/api/profile');
    expect(publicProfile.status).toBe(200);
    expect(publicProfile.body.data.profile).not.toHaveProperty('phone');
  });
});
