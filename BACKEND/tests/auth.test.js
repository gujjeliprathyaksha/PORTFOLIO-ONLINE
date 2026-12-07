process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-access-secret';
process.env.CLIENT_URL = 'http://localhost:3000';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Workspace = require('../models/Workspace');
const RefreshToken = require('../models/RefreshToken');
const ActivityLog = require('../models/ActivityLog');
const env = require('../config/env');
const emailService = require('../services/emailService');
const { forgotPasswordLimiter, loginLimiter } = require('../middleware/authRateLimiters');
const { seedAdmin } = require('../scripts/seedAdmin');

let mongo;

async function createAdmin(overrides = {}) {
  const passwordHash = await bcrypt.hash('ValidPassword123', 4);
  return Admin.create({
    name: 'Test Admin',
    email: 'admin@example.com',
    passwordHash,
    role: 'admin',
    ...overrides,
  });
}

function readCookie(response) {
  const cookie = response.headers['set-cookie'].find((header) => header.startsWith('refreshToken='));
  return cookie.match(/^refreshToken=([^;]+)/)[1];
}

function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

async function login(email = 'admin@example.com', password = 'ValidPassword123') {
  return request(app)
    .post('/api/auth/login')
    .set('X-Forwarded-For', '198.51.100.1')
    .send({ email, password });
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  loginLimiter.resetKey('198.51.100.1');
  forgotPasswordLimiter.resetKey('198.51.100.1');
  await Promise.all([
    Admin.deleteMany({}),
    Workspace.deleteMany({}),
    RefreshToken.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('admin authentication', () => {
  test('seed creates only the first superadmin', async () => {
    expect(await seedAdmin({
      name: 'Initial Admin',
      email: 'INITIAL@example.com',
      password: 'SeedPassword123',
    })).toBe(true);
    expect(await seedAdmin({
      name: 'Ignored Admin',
      email: 'ignored@example.com',
      password: 'OtherPassword123',
    })).toBe(false);

    const admins = await Admin.find({});
    expect(admins).toHaveLength(1);
    expect(admins[0].email).toBe('initial@example.com');
    expect(admins[0].role).toBe('superadmin');
    expect(admins[0].mustChangePassword).toBe(true);

    const loggedIn = await login('initial@example.com', 'SeedPassword123');
    const blocked = await request(app)
      .get('/api/admin/skills')
      .set(authHeader(loggedIn.body.data.accessToken));
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('MUST_CHANGE_PASSWORD');
  });

  describe('workspace owner isolation', () => {
    test('two provisioned owners can access only their own workspace metadata', async () => {
      await createAdmin({ role: 'superadmin' });
      const superadminLogin = await login();
      const superadminToken = superadminLogin.body.data.accessToken;

      async function provision(email, name) {
        return request(app)
          .post('/api/admin/workspaces')
          .set(authHeader(superadminToken))
          .send({ name, email });
      }

      const firstCreated = await provision('first@example.com', 'First Owner');
      const secondCreated = await provision('second@example.com', 'Second Owner');
      expect(firstCreated.status).toBe(201);
      expect(secondCreated.status).toBe(201);
      expect(firstCreated.body.data.admin.role).toBe('workspace-owner');
      expect(firstCreated.body.data.admin.mustChangePassword).toBe(true);
      expect(firstCreated.body.data.workspace.publicSlug).toMatch(/^[a-z0-9-]+$/);
      expect(secondCreated.body.data.workspace.publicSlug)
        .not.toBe(firstCreated.body.data.workspace.publicSlug);

      async function activate(created, email) {
        const loggedIn = await login(email, created.body.data.temporaryPassword);
        expect(loggedIn.status).toBe(200);
        const blocked = await request(app)
          .get('/api/workspace')
          .set(authHeader(loggedIn.body.data.accessToken));
        expect(blocked.status).toBe(403);
        expect(blocked.body.error.code).toBe('MUST_CHANGE_PASSWORD');

        const changed = await request(app)
          .patch('/api/auth/change-password')
          .set(authHeader(loggedIn.body.data.accessToken))
          .set('Cookie', `refreshToken=${readCookie(loggedIn)}`)
          .send({
            currentPassword: created.body.data.temporaryPassword,
            newPassword: 'WorkspacePassword123',
          });
        expect(changed.status).toBe(200);
        return loggedIn.body.data.accessToken;
      }

      const firstToken = await activate(firstCreated, 'first@example.com');
      const secondToken = await activate(secondCreated, 'second@example.com');
      const firstWorkspace = await request(app)
        .get('/api/workspace')
        .set(authHeader(firstToken));
      const secondWorkspace = await request(app)
        .get('/api/workspace')
        .set(authHeader(secondToken));

      expect(firstWorkspace.status).toBe(200);
      expect(secondWorkspace.status).toBe(200);
      expect(firstWorkspace.body.data.workspace.publicSlug)
        .toBe(firstCreated.body.data.workspace.publicSlug);
      expect(firstWorkspace.body.data.workspace.id)
        .toBe(firstCreated.body.data.workspace.id);
      expect(secondWorkspace.body.data.workspace.id)
        .toBe(secondCreated.body.data.workspace.id);
      expect(firstWorkspace.body.data.workspace.id)
        .not.toBe(secondWorkspace.body.data.workspace.id);

      const crossWorkspaceRead = await request(app)
        .get(`/api/workspace/${secondWorkspace.body.data.workspace.id}`)
        .set(authHeader(firstToken));
      expect(crossWorkspaceRead.status).toBe(404);
      expect(crossWorkspaceRead.body.error.code).toBe('NOT_FOUND');

      const legacyAdminRead = await request(app)
        .get('/api/admin/profile')
        .set(authHeader(firstToken));
      expect(legacyAdminRead.status).toBe(403);
      expect(legacyAdminRead.body.error.code).toBe('FORBIDDEN');
    });
  });

  test('login succeeds and never returns a password hash', async () => {
    await createAdmin();

    const response = await login();

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.body.data.admin).toEqual(expect.objectContaining({
      email: 'admin@example.com',
      role: 'admin',
    }));
    expect(response.body.data.admin).not.toHaveProperty('passwordHash');
    expect(readCookie(response)).toHaveLength(128);
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(response.headers['set-cookie'][0]).toContain('Path=/api/auth');
    expect(await RefreshToken.countDocuments({})).toBe(1);
    expect(await ActivityLog.countDocuments({ action: 'login_success' })).toBe(1);
  });

  test('wrong email and wrong password have the same credential response', async () => {
    await createAdmin();

    const wrongPassword = await login('admin@example.com', 'IncorrectPassword123');
    const wrongEmail = await login('unknown@example.com', 'IncorrectPassword123');

    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body).toEqual(wrongPassword.body);
    expect(wrongEmail.body.error.code).toBe('INVALID_CREDENTIALS');
    expect((await Admin.findOne({ email: 'admin@example.com' })).failedLoginAttempts).toBe(1);

    expect((await login()).status).toBe(200);
    const successfulAdmin = await Admin.findOne({ email: 'admin@example.com' });
    expect(successfulAdmin.failedLoginAttempts).toBe(0);
    expect(successfulAdmin.lockUntil).toBeNull();
  });

  test('locks an account after five failed login attempts', async () => {
    await createAdmin();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await login('admin@example.com', 'IncorrectPassword123');
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    }

    const admin = await Admin.findOne({ email: 'admin@example.com' });
    expect(admin.failedLoginAttempts).toBe(5);
    expect(admin.lockUntil.getTime()).toBeGreaterThan(Date.now());

    const locked = await login();
    expect(locked.status).toBe(401);
    expect(locked.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('expired lockout resets the failed-attempt counter', async () => {
    const admin = await createAdmin({
      failedLoginAttempts: 5,
      lockUntil: new Date(Date.now() - 1000),
    });

    const response = await login(admin.email, 'IncorrectPassword123');

    expect(response.status).toBe(401);
    const updatedAdmin = await Admin.findById(admin._id);
    expect(updatedAdmin.failedLoginAttempts).toBe(1);
    expect(updatedAdmin.lockUntil).toBeNull();
  });

  test('login and forgot-password rate limits return error envelopes', async () => {
    let loginResponse;
    for (let attempt = 0; attempt < 11; attempt += 1) {
      loginResponse = await login('missing@example.com', 'IncorrectPassword123');
    }

    expect(loginResponse.status).toBe(429);
    expect(loginResponse.body.error.code).toBe('LOGIN_RATE_LIMITED');

    let forgotResponse;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      forgotResponse = await request(app)
        .post('/api/auth/forgot-password')
        .set('X-Forwarded-For', '198.51.100.1')
        .send({ email: 'missing@example.com' });
    }

    expect(forgotResponse.status).toBe(429);
    expect(forgotResponse.body.error.code).toBe('FORGOT_PASSWORD_RATE_LIMITED');
  });

  test('refresh rotates tokens and replay revokes every session', async () => {
    await createAdmin();
    const firstLogin = await login();
    const originalToken = readCookie(firstLogin);

    const rotated = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `refreshToken=${originalToken}`);
    const rotatedToken = readCookie(rotated);

    expect(rotated.status).toBe(200);
    expect(rotatedToken).not.toBe(originalToken);
    const oldRecord = await RefreshToken.findOne({
      tokenHash: require('../services/tokenService').hashToken(originalToken),
    });
    expect(oldRecord.revokedAt).toBeInstanceOf(Date);
    expect(oldRecord.replacedBy).toBeTruthy();

    const replay = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `refreshToken=${originalToken}`);
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSED');
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);

    const newTokenAfterReplay = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `refreshToken=${rotatedToken}`);
    expect(newTokenAfterReplay.status).toBe(401);
  });

  test('cookie authentication endpoints reject disallowed origins', async () => {
    await createAdmin();
    const loggedIn = await login();

    const refresh = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'https://evil.example')
      .set('Cookie', `refreshToken=${readCookie(loggedIn)}`);
    expect(refresh.status).toBe(403);

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'https://evil.example')
      .set('Cookie', `refreshToken=${readCookie(loggedIn)}`);
    expect(logout.status).toBe(403);
  });

  test('expired access token returns TOKEN_EXPIRED', async () => {
    const admin = await createAdmin();
    const expiredToken = jwt.sign(
      { sub: admin.id, role: admin.role },
      env.jwtAccessSecret,
      { expiresIn: '-1s' },
    );

    const response = await request(app).get('/api/auth/me').set(authHeader(expiredToken));

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('TOKEN_EXPIRED');
  });

  test('forgot password response does not reveal whether the email exists and reset revokes sessions', async () => {
    const admin = await createAdmin();
    const loggedIn = await login();
    const oldRefreshToken = readCookie(loggedIn);
    const mailSpy = jest.spyOn(emailService, 'sendPasswordReset').mockResolvedValue(true);

    const knownEmail = await request(app)
      .post('/api/auth/forgot-password')
      .set('X-Forwarded-For', '198.51.100.1')
      .send({ email: admin.email });
    const unknownEmail = await request(app)
      .post('/api/auth/forgot-password')
      .set('X-Forwarded-For', '198.51.100.1')
      .send({ email: 'missing@example.com' });

    expect(knownEmail.status).toBe(200);
    expect(unknownEmail.status).toBe(200);
    expect(knownEmail.body).toEqual(unknownEmail.body);
    expect(mailSpy).toHaveBeenCalledTimes(1);

    const resetUrl = new URL(mailSpy.mock.calls[0][1]);
    const resetToken = resetUrl.searchParams.get('token');
    const reset = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: resetToken, newPassword: 'ChangedPassword123' });

    expect(reset.status).toBe(200);
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
    expect((await login(admin.email, 'ChangedPassword123')).status).toBe(200);

    const refreshOldSession = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `refreshToken=${oldRefreshToken}`);
    expect(refreshOldSession.status).toBe(401);
  });

  test('invalid and expired reset tokens cannot change passwords', async () => {
    const admin = await createAdmin();
    admin.resetTokenHash = require('../services/tokenService').hashToken('a'.repeat(64));
    admin.resetTokenExpires = new Date(Date.now() - 1000);
    await admin.save();

    const expired = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'a'.repeat(64), newPassword: 'ExpiredPassword123' });
    expect(expired.status).toBe(400);
    expect(expired.body.error.code).toBe('INVALID_RESET_TOKEN');

    const invalid = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'b'.repeat(64), newPassword: 'InvalidPassword123' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('INVALID_RESET_TOKEN');
  });

  test('protected route without access token returns 401', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  test('Mongo operators in password input are rejected', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: { $gt: '' } });

    expect([400, 401]).toContain(response.status);
    expect(JSON.stringify(response.body)).not.toContain('$gt');
  });

  test('admin role cannot access superadmin routes', async () => {
    await createAdmin();
    const loggedIn = await login();

    const response = await request(app)
      .post('/api/admin/admins')
      .set(authHeader(loggedIn.body.data.accessToken))
      .send({ name: 'New Admin', email: 'new@example.com' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  test('disabled admin cannot log in', async () => {
    await createAdmin({ isActive: false });

    const response = await login('admin@example.com', 'WrongPassword123');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('superadmin can disable another admin but not their own account', async () => {
    await createAdmin({ role: 'superadmin' });
    const superadminLogin = await login();
    const target = await createAdmin({
      name: 'Target Admin',
      email: 'target@example.com',
    });

    const selfDisable = await request(app)
      .patch(`/api/admin/admins/${(await Admin.findOne({ role: 'superadmin' })).id}/status`)
      .set(authHeader(superadminLogin.body.data.accessToken))
      .send({ isActive: false });
    expect(selfDisable.status).toBe(400);
    expect(selfDisable.body.error.code).toBe('CANNOT_DISABLE_SELF');

    const disabled = await request(app)
      .patch(`/api/admin/admins/${target.id}/status`)
      .set(authHeader(superadminLogin.body.data.accessToken))
      .send({ isActive: false });
    expect(disabled.status).toBe(200);
    expect(disabled.body.data.admin.isActive).toBe(false);
    expect(disabled.body.data.admin).not.toHaveProperty('passwordHash');
    const statusAudit = await ActivityLog.findOne({
      action: 'admin_status_changed',
      entityId: target._id,
    });
    expect(statusAudit.actor.toString()).toBe((await Admin.findOne({ role: 'superadmin' })).id);
    expect(statusAudit.meta).toEqual({ isActive: false });
  });

  test('temporary-password admins can use allowed routes but are blocked from admin routes', async () => {
    await createAdmin({ role: 'superadmin' });
    const superadminLogin = await login();
    const created = await request(app)
      .post('/api/admin/admins')
      .set(authHeader(superadminLogin.body.data.accessToken))
      .send({ name: 'Temporary Admin', email: 'temporary@example.com' });

    expect(created.status).toBe(201);
    expect(created.body.data.admin.mustChangePassword).toBe(true);
    expect(created.body.data.admin).not.toHaveProperty('passwordHash');
    const createAudit = await ActivityLog.findOne({
      action: 'admin_created',
      entityId: created.body.data.admin.id,
    });
    expect(createAudit.actor.toString()).toBe((await Admin.findOne({ role: 'superadmin' })).id);
    expect(createAudit.meta).toEqual({ role: 'admin' });

    const temporaryLogin = await login('temporary@example.com', created.body.data.temporaryPassword);
    const accessToken = temporaryLogin.body.data.accessToken;
    expect((await request(app).get('/api/auth/me').set(authHeader(accessToken))).status).toBe(200);

    const blocked = await request(app)
      .post('/api/admin/admins')
      .set(authHeader(accessToken))
      .send({ name: 'Blocked Admin', email: 'blocked@example.com' });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('MUST_CHANGE_PASSWORD');

    const changed = await request(app)
      .patch('/api/auth/change-password')
      .set(authHeader(accessToken))
      .set('Cookie', `refreshToken=${readCookie(temporaryLogin)}`)
      .send({
        currentPassword: created.body.data.temporaryPassword,
        newPassword: 'PermanentPassword123',
      });
    expect(changed.status).toBe(200);
    expect((await Admin.findOne({ email: 'temporary@example.com' })).mustChangePassword).toBe(false);
    expect(await ActivityLog.countDocuments({ action: 'admin_created' })).toBe(1);
  });

  test('change password requires current password and logout revokes its refresh token', async () => {
    const admin = await createAdmin();
    const loggedIn = await login();
    const token = readCookie(loggedIn);
    const changed = await request(app)
      .patch('/api/auth/change-password')
      .set(authHeader(loggedIn.body.data.accessToken))
      .set('Cookie', `refreshToken=${token}`)
      .send({
        currentPassword: 'ValidPassword123',
        newPassword: 'AnotherPassword123',
      });

    expect(changed.status).toBe(200);
    expect((await login(admin.email, 'AnotherPassword123')).status).toBe(200);
    expect(await RefreshToken.countDocuments({ admin: admin._id, revokedAt: null })).toBe(2);

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', `refreshToken=${token}`);
    expect(logout.status).toBe(200);
    expect(logout.headers['set-cookie'][0]).toContain('refreshToken=;');
    expect(await ActivityLog.countDocuments({ action: 'logout' })).toBe(1);

    const refreshAfterLogout = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', `refreshToken=${token}`);
    expect(refreshAfterLogout.status).toBe(401);
    expect([
      'INVALID_REFRESH_TOKEN',
      'REFRESH_TOKEN_REUSED',
    ]).toContain(refreshAfterLogout.body.error.code);
  });
});
