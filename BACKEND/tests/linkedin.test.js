process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'linkedin-test-secret';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Profile = require('../models/Profile');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Skill = require('../models/Skill');
const env = require('../config/env');

let mongo;
let authorization;

const manualPayload = {
  linkedinUrl: 'https://www.linkedin.com/in/example-user',
  profile: {
    headline: 'Software Engineer',
    summary: 'Builds reliable web applications.',
    location: 'Hyderabad',
  },
  experience: [{
    type: 'work',
    organization: 'Example Corp',
    role: 'Backend Engineer',
    location: 'Hyderabad',
    startDate: '2024-01-01',
    endDate: null,
    isCurrent: true,
    responsibilities: ['Built APIs'],
    technologies: ['Node.js'],
  }],
  education: [{
    level: 'graduation',
    institution: 'Example University',
    course: 'Computer Science',
    startYear: 2020,
    endYear: 2024,
  }],
  skills: [{
    name: 'Node.js',
    category: 'backend',
    level: 80,
    levelLabel: 'advanced',
    status: 'using',
  }],
};

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  const admin = await Admin.create({
    name: 'LinkedIn Admin',
    email: 'linkedin@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${jwt.sign(
    { sub: admin.id, role: admin.role },
    env.jwtAccessSecret,
  )}`;
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Profile.deleteMany({}),
    Experience.deleteMany({}),
    Education.deleteMany({}),
    Skill.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('LinkedIn manual profile import', () => {
  test('rejects unauthorized and invalid manual profile data', async () => {
    const unauthorized = await request(app)
      .post('/api/admin/linkedin/preview-manual')
      .send(manualPayload);
    expect(unauthorized.status).toBe(401);

    const invalidUrl = await request(app)
      .post('/api/admin/linkedin/preview-manual')
      .set('Authorization', authorization)
      .send({ ...manualPayload, linkedinUrl: 'https://example.com/in/fake' });
    expect(invalidUrl.status).toBe(400);

    const invalidDates = await request(app)
      .post('/api/admin/linkedin/preview-manual')
      .set('Authorization', authorization)
      .send({
        ...manualPayload,
        experience: [{
          ...manualPayload.experience[0],
          isCurrent: false,
          endDate: null,
        }],
      });
    expect(invalidDates.status).toBe(400);
  });

  test('preview requires explicit review and does not persist records', async () => {
    const preview = await request(app)
      .post('/api/admin/linkedin/preview-manual')
      .set('Authorization', authorization)
      .send(manualPayload);
    expect(preview.status).toBe(200);
    expect(preview.body.data.preview.source).toBe('manual');
    expect(preview.body.data.preview.reviewed).toBe(false);
    expect(preview.body.data.preview.experience[0].isVisible).toBe(false);

    expect(await Experience.countDocuments({})).toBe(0);
    expect(await Education.countDocuments({})).toBe(0);
    expect(await Skill.countDocuments({})).toBe(0);

    const unapproved = await request(app)
      .post('/api/admin/linkedin/import-manual')
      .set('Authorization', authorization)
      .send({
        ...manualPayload,
        reviewedAt: new Date().toISOString(),
        approved: false,
      });
    expect(unapproved.status).toBe(400);
  });

  test('approved review imports hidden records and workspace selector is rejected', async () => {
    await Profile.create({
      singletonKey: 'profile',
      fullName: 'Portfolio Owner',
      socialLinks: [],
    });

    const imported = await request(app)
      .post('/api/admin/linkedin/import-manual')
      .set('Authorization', authorization)
      .send({
        ...manualPayload,
        approved: true,
        reviewedAt: new Date().toISOString(),
      });
    expect(imported.status).toBe(201);
    expect(imported.body.data.imported.profileUpdated).toBe(true);
    expect(await Experience.countDocuments({ isVisible: false })).toBe(1);
    expect(await Education.countDocuments({ isVisible: false })).toBe(1);
    expect(await Skill.countDocuments({ isVisible: false })).toBe(1);

    const tenantLeak = await request(app)
      .post('/api/admin/linkedin/preview-manual')
      .set('Authorization', authorization)
      .set('x-tenant-id', 'another-workspace')
      .send(manualPayload);
    expect(tenantLeak.status).toBe(400);
    expect(tenantLeak.body.error.code).toBe('WORKSPACE_SELECTOR_NOT_ALLOWED');
  });

  test('public profile exposes LinkedIn URL but public lists omit hidden imports', async () => {
    await Profile.create({
      singletonKey: 'profile',
      fullName: 'Portfolio Owner',
      headline: { en: 'Original headline' },
      showPhone: false,
      phone: '+91 99999 99999',
    });

    await request(app)
      .post('/api/admin/linkedin/import-manual')
      .set('Authorization', authorization)
      .send({
        ...manualPayload,
        approved: true,
        reviewedAt: new Date().toISOString(),
      });

    const publicProfile = await request(app).get('/api/profile');
    expect(publicProfile.status).toBe(200);
    expect(publicProfile.body.data.profile).not.toHaveProperty('phone');
    expect(publicProfile.body.data.profile.socialLinks)
      .toContainEqual(expect.objectContaining({
        platform: 'linkedin',
        url: 'https://www.linkedin.com/in/example-user',
      }));

    expect((await request(app).get('/api/experience')).body.data.items).toHaveLength(0);
    expect((await request(app).get('/api/education')).body.data.items).toHaveLength(0);
    expect((await request(app).get('/api/skills')).body.data.items).toHaveLength(0);
  });
});
