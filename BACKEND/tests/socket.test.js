process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-socket-secret';

const http = require('http');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const { io: createSocketClient } = require('socket.io-client');

const app = require('../app');
const Admin = require('../models/Admin');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const emailService = require('../services/emailService');
const tokenService = require('../services/tokenService');
const contactRateLimiter = require('../middleware/contactRateLimiter');
const { ADMIN_ROOM, getIO, initSocket } = require('../sockets');

const testIp = '198.51.100.3';
let mongo;
let admin;
let accessToken;
let httpServer;
let socketServer;
let serverUrl;

function connectSocket(auth) {
  const socket = createSocketClient(serverUrl, {
    auth,
    autoConnect: false,
    reconnection: false,
    timeout: 2000,
  });
  const connected = new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
  socket.connect();
  return { connected, socket };
}

function waitForEvent(socket, eventName) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${eventName}`)), 1000);
    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

function waitForConnectionError(auth) {
  const socket = createSocketClient(serverUrl, {
    auth,
    autoConnect: false,
    reconnection: false,
    timeout: 2000,
  });
  const failed = new Promise((resolve) => socket.once('connect_error', resolve));
  socket.connect();
  return failed.then((error) => {
    socket.close();
    return error;
  });
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  httpServer = http.createServer(app);
  socketServer = initSocket(httpServer);
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  serverUrl = `http://127.0.0.1:${httpServer.address().port}`;
}, 120000);

beforeEach(async () => {
  contactRateLimiter.resetKey(testIp);
  await Promise.all([
    Admin.deleteMany({}),
    AnalyticsEvent.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({}),
  ]);
  admin = await Admin.create({
    name: 'Socket Admin',
    email: 'socket-admin@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  accessToken = tokenService.signAccessToken(admin);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  if (socketServer) {
    await new Promise((resolve) => socketServer.close(resolve));
  }
  await mongoose.disconnect();
  await mongo.stop();
});

describe('authenticated admin sockets', () => {
  test('uses a workspace-qualified admin room and server-derived context', async () => {
    expect(ADMIN_ROOM).toBe('workspace:single-owner:admins');
    const { connected, socket } = connectSocket({ token: accessToken });
    await connected;
    expect(await socketServer.in(ADMIN_ROOM).fetchSockets()).toHaveLength(1);
    socket.close();
  });

  test('rejects missing and expired tokens and disabled admins', async () => {
    const missingTokenError = await waitForConnectionError({});
    expect(missingTokenError.message).toBe('UNAUTHENTICATED');

    const expiredToken = jwt.sign(
      { sub: admin.id },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: -1 },
    );
    const expiredTokenError = await waitForConnectionError({ token: expiredToken });
    expect(expiredTokenError.message).toBe('TOKEN_EXPIRED');

    admin.isActive = false;
    await admin.save();
    const disabledAdminError = await waitForConnectionError({ token: accessToken });
    expect(disabledAdminError.message).toBe('UNAUTHENTICATED');
  });

  test('does not join workspace owners to the legacy admin room', async () => {
    const workspaceOwner = await Admin.create({
      name: 'Workspace Owner',
      email: 'workspace-owner@example.com',
      passwordHash: await bcrypt.hash('ValidPassword123', 4),
      role: 'workspace-owner',
    });
    const error = await waitForConnectionError({
      token: tokenService.signAccessToken(workspaceOwner),
    });
    expect(error.message).toBe('UNAUTHENTICATED');
    expect(await socketServer.in(ADMIN_ROOM).fetchSockets()).toHaveLength(0);
  });

  test('rejects client-supplied workspace selectors', async () => {
    const error = await waitForConnectionError({
      token: accessToken,
      tenantId: 'another-workspace',
    });
    expect(error.message).toBe('WORKSPACE_SELECTOR_NOT_ALLOWED');
  });

  test('emits new message and notification events to a valid admin within one second', async () => {
    const { connected, socket } = connectSocket({ token: accessToken });
    await connected;
    expect(getIO()).toBe(socketServer);

    const notificationEvent = waitForEvent(socket, 'notification:new');
    const unreadCountEvent = waitForEvent(socket, 'notification:unreadCount');
    const messageEvent = waitForEvent(socket, 'message:new');
    jest.spyOn(emailService, 'send').mockResolvedValue(true);
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    const response = await request(app)
      .post('/api/contact')
      .set('X-Forwarded-For', testIp)
      .send({
        type: 'contact',
        name: 'Taylor Visitor',
        email: 'visitor@example.com',
        subject: 'Realtime update',
        message: 'Please notify the connected admin.',
      });

    expect(response.status).toBe(201);
    const [notification, unreadCount, message] = await Promise.all([
      notificationEvent,
      unreadCountEvent,
      messageEvent,
    ]);
    expect(notification).toEqual(expect.objectContaining({
      type: 'contact',
      title: 'contact enquiry from Taylor Visitor',
    }));
    expect(unreadCount).toBe(1);
    expect(message).toEqual(expect.objectContaining({
      type: 'contact',
      name: 'Taylor Visitor',
      subject: 'Realtime update',
    }));
    expect(message.id).toBe((await Message.findOne({})).id);

    const savedNotification = await Notification.findOne({});
    const freshUnreadCount = waitForEvent(socket, 'notification:unreadCount');
    const marked = await request(app)
      .patch(`/api/admin/notifications/${savedNotification.id}/read`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(marked.status).toBe(200);
    expect(await freshUnreadCount).toBe(0);

    socket.close();
  });
});
