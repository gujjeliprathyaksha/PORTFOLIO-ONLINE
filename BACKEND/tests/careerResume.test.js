process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'career-resume-test-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Resume = require('../models/Resume');
const { JobApplication } = require('../models/JobApplication');
const CareerMilestone = require('../models/CareerMilestone');
const tokenService = require('../services/tokenService');

let mongo;
let authorization;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  const admin = await Admin.create({
    name: 'Career Admin',
    email: 'career@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${tokenService.signAccessToken(admin)}`;
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Resume.deleteMany({}),
    JobApplication.deleteMany({}),
    CareerMilestone.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('resume and career job tracker', () => {
  test('resume upload validates metadata and file remains owner-only in admin routes', async () => {
    const resume = await request(app)
      .post('/api/admin/resumes')
      .set('Authorization', authorization)
      .send({
        title: 'Backend Resume',
        versionLabel: 'v1',
        locale: 'en',
        targetRole: 'Backend Engineer',
        source: 'uploaded',
        parseStatus: 'unsupported',
        file: {
          url: 'https://res.cloudinary.com/demo/raw/upload/portfolio/resumes/resume.pdf',
          publicId: 'portfolio/resumes/resume.pdf',
          resourceType: 'raw',
          format: 'pdf',
          bytes: 1000,
        },
      });
    expect(resume.status).toBe(201);
    expect(resume.body.data.item.locale).toBe('en');
    expect(resume.body.data.item.targetRole).toBe('Backend Engineer');
    expect(resume.body.data.item).not.toHaveProperty('parsedText');

    const unauthorized = await request(app).get('/api/admin/resumes');
    expect(unauthorized.status).toBe(401);

    const tenantLeak = await request(app)
      .get('/api/admin/resumes')
      .set('Authorization', authorization)
      .set('x-tenant-id', 'another');
    expect(tenantLeak.status).toBe(400);
  });

  test('career milestones validate IANA timezones and skill progress', async () => {
    const invalidTimezone = await request(app)
      .post('/api/admin/career')
      .set('Authorization', authorization)
      .send({
        type: 'currently_learning',
        title: { en: 'Node.js' },
        progress: 40,
        date: '2026-01-01T00:00:00.000Z',
        timezone: 'Invalid/Zone',
      });
    expect(invalidTimezone.status).toBe(400);

    const valid = await request(app)
      .post('/api/admin/career')
      .set('Authorization', authorization)
      .send({
        type: 'currently_learning',
        title: { en: 'Node.js' },
        progress: 40,
        date: '2026-01-01T00:00:00.000Z',
        timezone: 'Asia/Kolkata',
      });
    expect(valid.status).toBe(201);
    expect(valid.body.data.item.timezone).toBe('Asia/Kolkata');
  });

  test('job status transitions are explicit and interview dates are validated', async () => {
    const created = await request(app)
      .post('/api/admin/job-applications')
      .set('Authorization', authorization)
      .send({
        company: 'Example',
        role: 'Backend Engineer',
        status: 'saved',
        timezone: 'UTC',
      });
    expect(created.status).toBe(201);
    const id = created.body.data.item._id;

    const invalid = await request(app)
      .patch(`/api/admin/job-applications/${id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'accepted' });
    expect(invalid.status).toBe(409);
    expect(invalid.body.error.code).toBe('INVALID_STATUS_TRANSITION');

    const applied = await request(app)
      .patch(`/api/admin/job-applications/${id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'applied' });
    expect(applied.status).toBe(200);
    expect(applied.body.data.item.appliedAt).toBeTruthy();

    const interview = await request(app)
      .patch(`/api/admin/job-applications/${id}/status`)
      .set('Authorization', authorization)
      .send({
        status: 'interview',
        interviewAt: '2026-12-20T10:00:00.000Z',
        timezone: 'Asia/Kolkata',
      });
    expect(interview.status).toBe(200);
    expect(interview.body.data.item.timezone).toBe('Asia/Kolkata');
  });

  test('CSV export requires authorization and neutralizes formula injection', async () => {
    await JobApplication.create({
      company: '=HYPERLINK("evil")',
      role: '+SUM(1,1)',
      location: '@attack',
      status: 'saved',
      timezone: 'UTC',
      notes: '-2+3',
    });

    const unauthorized = await request(app).get('/api/admin/job-applications/export.csv');
    expect(unauthorized.status).toBe(401);

    const exported = await request(app)
      .get('/api/admin/job-applications/export.csv')
      .set('Authorization', authorization);
    expect(exported.status).toBe(200);
    expect(exported.headers['content-type']).toMatch(/text\/csv/);
    expect(exported.text).toContain('"\'=HYPERLINK(""evil"")"');
    expect(exported.text).toContain('"\'+SUM(1,1)"');
    expect(exported.text).not.toContain('=HYPERLINK("evil")');

    const tenantLeak = await request(app)
      .get('/api/admin/job-applications/export.csv')
      .set('Authorization', authorization)
      .set('x-workspace-id', 'other');
    expect(tenantLeak.status).toBe(400);
  });
});
