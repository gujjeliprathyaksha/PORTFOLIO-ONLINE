process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-admin-data-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');

const app = require('../app');
const ActivityLog = require('../models/ActivityLog');
const Admin = require('../models/Admin');
const ContentVersion = require('../models/ContentVersion');
const Skill = require('../models/Skill');
const tokenService = require('../services/tokenService');

let mongo;
let admin;
let accessToken;

function authHeader(token = accessToken) {
  return { Authorization: `Bearer ${token}` };
}

async function createSkill(name) {
  return request(app)
    .post('/api/admin/skills')
    .set(authHeader())
    .send({
      name,
      category: 'frontend',
      level: 75,
      levelLabel: 'advanced',
      status: 'using',
    });
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  await Promise.all([
    ActivityLog.deleteMany({}),
    Admin.deleteMany({}),
    ContentVersion.deleteMany({}),
    Skill.deleteMany({}),
  ]);
  admin = await Admin.create({
    name: 'Audit Admin',
    email: 'audit@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  accessToken = tokenService.signAccessToken(admin);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('content history and activity APIs', () => {
  test('compares versions and restores old content after snapshotting current state', async () => {
    const created = await createSkill('React');
    expect(created.status).toBe(201);
    const skillId = created.body.data.item._id;

    expect((await request(app)
      .patch(`/api/admin/skills/${skillId}`)
      .set(authHeader())
      .send({ name: 'Vue' })).status).toBe(200);
    expect((await request(app)
      .patch(`/api/admin/skills/${skillId}`)
      .set(authHeader())
      .send({ name: 'Svelte' })).status).toBe(200);

    const list = await request(app)
      .get(`/api/admin/content-versions?model=Skill&docId=${skillId}`)
      .set(authHeader());
    expect(list.status).toBe(200);
    expect(list.body.data.items.map((item) => item.version)).toEqual([2, 1]);
    expect(list.body.data.items[0]).not.toHaveProperty('data');
    const [newer, older] = list.body.data.items;

    const compared = await request(app)
      .get(`/api/admin/content-versions/compare?a=${older._id}&b=${newer._id}`)
      .set(authHeader());
    expect(compared.status).toBe(200);
    expect(compared.body.data.changedFields).toContain('name');

    const restored = await request(app)
      .post(`/api/admin/content-versions/${older._id}/restore`)
      .set(authHeader());
    expect(restored.status).toBe(200);
    expect(restored.body.data.item.name).toBe('React');
    expect(restored.body.data.item._id).toBe(skillId);

    const snapshots = await ContentVersion.find({ model: 'Skill', docId: skillId })
      .sort({ version: 1 });
    expect(snapshots).toHaveLength(3);
    expect(snapshots[2].data.name).toBe('Svelte');
    expect(await Skill.findById(skillId).then((skill) => skill.name)).toBe('React');
    expect(await ActivityLog.countDocuments({ action: 'content_restored' })).toBe(1);
  });

  test('rejects unregistered models and restricts version APIs to admins', async () => {
    const unauthenticated = await request(app)
      .get('/api/admin/content-versions?model=Skill&docId=507f1f77bcf86cd799439011');
    expect(unauthenticated.status).toBe(401);

    const unknownModel = await request(app)
      .get('/api/admin/content-versions?model=Admin&docId=507f1f77bcf86cd799439011')
      .set(authHeader());
    expect(unknownModel.status).toBe(400);
    expect(unknownModel.body.error.code).toBe('INVALID_MODEL');
  });

  test('activity logs are paginated, newest first, and filterable', async () => {
    await ActivityLog.create([
      {
        actor: admin._id,
        action: 'skill_updated',
        entityType: 'skill',
        createdAt: new Date('2026-12-02T09:00:00.000Z'),
      },
      {
        actor: admin._id,
        action: 'skill_deleted',
        entityType: 'skill',
        createdAt: new Date('2026-12-02T10:00:00.000Z'),
      },
      {
        actor: admin._id,
        action: 'skill_updated',
        entityType: 'skill',
        createdAt: new Date('2026-11-30T10:00:00.000Z'),
      },
    ]);

    const unauthorized = await request(app).get('/api/admin/activity-logs');
    expect(unauthorized.status).toBe(401);

    const response = await request(app)
      .get(`/api/admin/activity-logs?actor=${admin.id}&action=skill_updated&from=2026-12-01&to=2026-12-03&page=1&limit=1`)
      .set(authHeader());
    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].action).toBe('skill_updated');
    expect(response.body.data.items[0].actor.name).toBe('Audit Admin');
    expect(response.body.data.pagination).toEqual(expect.objectContaining({
      page: 1,
      limit: 1,
      total: 1,
      pages: 1,
    }));
  });
});
