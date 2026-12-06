process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-connected-accounts-secret';
delete process.env.REDIS_URL;

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const ActivityLog = require('../models/ActivityLog');
const ConnectedAccount = require('../models/ConnectedAccount');
const ContentVersion = require('../models/ContentVersion');
const Profile = require('../models/Profile');
const Admin = require('../models/Admin');
const tokenService = require('../services/tokenService');

let mongo;
let authorization;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  const admin = await Admin.create({
    name: 'Connected Account Admin',
    email: 'connected-account-admin@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${tokenService.signAccessToken(admin)}`;
}, 120000);

beforeEach(async () => {
  await Promise.all([
    ActivityLog.deleteMany({}),
    ConnectedAccount.deleteMany({}),
    ContentVersion.deleteMany({}),
    Profile.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('connected account links', () => {
  test('requires admin authentication for account management', async () => {
    const list = await request(app).get('/api/admin/connected-accounts');
    const create = await request(app)
      .post('/api/admin/connected-accounts')
      .send({ platform: 'github', profileUrl: 'https://github.com/example' });

    expect(list.status).toBe(401);
    expect(create.status).toBe(401);
  });

  test('creates private manual links, permits multiple accounts, and publishes only by explicit owner action', async () => {
    await Profile.create({ fullName: 'Portfolio Owner', isDiscoverable: true });

    const first = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'github',
        username: 'developer-one',
        profileUrl: 'https://github.com/developer-one',
      });

    const second = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'github',
        username: 'developer-two',
        profileUrl: 'https://github.com/developer-two',
      });

    expect(first.status).toBe(201);
    expect(first.body.data.item).toEqual(expect.objectContaining({
      platform: 'github',
      username: 'developer-one',
      visibility: 'private',
      connectionMethod: 'manual',
      connectionStatus: 'unverified',
      lastSyncedAt: null,
    }));
    expect(second.status).toBe(201);
    expect(await ConnectedAccount.countDocuments({ platform: 'github' })).toBe(2);

    const hidden = await request(app).get('/api/connected-accounts');
    expect(hidden.body.data.items).toEqual([]);

    const published = await request(app)
      .patch(`/api/admin/connected-accounts/${first.body.data.item._id}/visibility`)
      .set('Authorization', authorization)
      .send({ visibility: 'public' });
    expect(published.status).toBe(200);

    const visible = await request(app).get('/api/connected-accounts');
    expect(visible.status).toBe(200);
    expect(visible.body.data.items).toHaveLength(1);
    expect(visible.body.data.items[0]).toEqual({
      id: first.body.data.item._id,
      platform: 'github',
      platformName: '',
      username: 'developer-one',
      profileUrl: 'https://github.com/developer-one',
      profileImageUrl: '',
      connectionMethod: 'manual',
      connectionStatus: 'unverified',
      lastSyncedAt: null,
      statistics: null,
      isFeatured: false,
      order: 0,
    });
    expect(visible.body.data.items[0]).not.toHaveProperty('visibility');
    expect(visible.body.data.items[0]).not.toHaveProperty('createdAt');
  });

  test('keeps linked accounts private when the portfolio is not discoverable', async () => {
    await Profile.create({ fullName: 'Private Owner', isDiscoverable: false });
    const created = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'linkedin',
        username: 'private-owner',
        profileUrl: 'https://www.linkedin.com/in/private-owner',
        visibility: 'public',
      });
    expect(created.status).toBe(201);

    const response = await request(app).get('/api/connected-accounts');
    expect(response.status).toBe(200);
    expect(response.body.data.items).toEqual([]);
    expect(response.body.data.pagination.total).toBe(0);
  });

  test('validates external URLs and rejects client-supplied credentials', async () => {
    const localUrl = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'other',
        platformName: 'My profile',
        profileUrl: 'http://localhost/private',
      });
    expect(localUrl.status).toBe(400);

    const tokenBody = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'github',
        profileUrl: 'https://github.com/example',
        accessToken: 'must-not-be-accepted',
      });
    expect(tokenBody.status).toBe(400);

    const invalidOther = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({ platform: 'other', profileUrl: 'https://example.com' });
    expect(invalidOther.status).toBe(400);

    const sanitizedOther = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'other',
        platformName: '<b>Creator profile</b>',
        username: '<i>creator</i>',
        profileUrl: 'https://example.com/creator',
      });
    expect(sanitizedOther.status).toBe(201);
    expect(sanitizedOther.body.data.item.platformName).toBe('Creator profile');
    expect(sanitizedOther.body.data.item.username).toBe('creator');
  });

  test('supports owner CRUD, filtering, and ordering without losing existing values on partial update', async () => {
    const first = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'medium',
        username: 'writer',
        profileUrl: 'https://medium.com/@writer',
      });
    const second = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'leetcode',
        username: 'coder',
        profileUrl: 'https://leetcode.com/coder',
      });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    const custom = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .send({
        platform: 'other',
        platformName: 'Custom site',
        profileUrl: 'https://example.com/custom',
      });
    expect(custom.status).toBe(201);
    const changedPlatform = await request(app)
      .patch(`/api/admin/connected-accounts/${custom.body.data.item._id}`)
      .set('Authorization', authorization)
      .send({
        platform: 'github',
        profileUrl: 'https://github.com/custom',
      });
    expect(changedPlatform.status).toBe(200);
    expect(changedPlatform.body.data.item.platformName).toBe('');
    await request(app)
      .delete(`/api/admin/connected-accounts/${custom.body.data.item._id}`)
      .set('Authorization', authorization);

    const updated = await request(app)
      .patch(`/api/admin/connected-accounts/${first.body.data.item._id}`)
      .set('Authorization', authorization)
      .send({ username: 'writer-updated' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.item.visibility).toBe('private');
    expect(updated.body.data.item.profileUrl).toBe('https://medium.com/@writer');

    const filtered = await request(app)
      .get('/api/admin/connected-accounts?platform=leetcode')
      .set('Authorization', authorization);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.items).toHaveLength(1);
    expect(filtered.body.data.items[0].username).toBe('coder');

    const reordered = await request(app)
      .patch('/api/admin/connected-accounts/reorder')
      .set('Authorization', authorization)
      .send({
        items: [
          { id: first.body.data.item._id, order: 2 },
          { id: second.body.data.item._id, order: 1 },
        ],
      });
    expect(reordered.status).toBe(200);
    expect(reordered.body.data.items[0].username).toBe('coder');

    const deleted = await request(app)
      .delete(`/api/admin/connected-accounts/${first.body.data.item._id}`)
      .set('Authorization', authorization);
    expect(deleted.status).toBe(200);
    expect(await ConnectedAccount.countDocuments()).toBe(1);
  });

  test('rejects client-supplied workspace authority', async () => {
    const response = await request(app)
      .post('/api/admin/connected-accounts')
      .set('Authorization', authorization)
      .set('x-workspace-id', 'another-workspace')
      .send({
        platform: 'github',
        profileUrl: 'https://github.com/example',
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('WORKSPACE_SELECTOR_NOT_ALLOWED');
  });
});
