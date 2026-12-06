process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-contact-secret';
process.env.SMTP_HOST = 'smtp.example.com';
process.env.SMTP_PORT = '587';
process.env.SMTP_USER = 'smtp-user';
process.env.SMTP_PASS = 'smtp-pass';
process.env.MAIL_FROM = 'portfolio@example.com';
process.env.ADMIN_NOTIFY_EMAIL = 'fallback@example.com';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const nodemailer = require('nodemailer');
const mailTransport = { sendMail: jest.fn() };
nodemailer.createTransport.mockReturnValue(mailTransport);

const app = require('../app');
const Admin = require('../models/Admin');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Settings = require('../models/Settings');
const emailService = require('../services/emailService');
const tokenService = require('../services/tokenService');
const contactRateLimiter = require('../middleware/contactRateLimiter');

const testIp = '198.51.100.2';
let mongo;
let admin;
let accessToken;

function authHeader(token = accessToken) {
  return { Authorization: `Bearer ${token}` };
}

function contactBody(overrides = {}) {
  return {
    type: 'contact',
    name: 'Taylor Visitor',
    email: 'visitor@example.com',
    subject: 'Portfolio question',
    message: 'Hello, I would like to discuss your work.',
    ...overrides,
  };
}

async function createMessage(overrides = {}) {
  return Message.create({
    type: 'contact',
    name: 'Taylor Visitor',
    email: 'visitor@example.com',
    subject: 'Portfolio question',
    message: 'Hello, I would like to discuss your work.',
    ...overrides,
  });
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  contactRateLimiter.resetKey(testIp);
  mailTransport.sendMail.mockReset().mockResolvedValue({});
  await Promise.all([
    Admin.deleteMany({}),
    AnalyticsEvent.deleteMany({}),
    Message.deleteMany({}),
    Notification.deleteMany({}),
    Settings.deleteMany({}),
  ]);
  admin = await Admin.create({
    name: 'Contact Admin',
    email: 'admin@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  accessToken = tokenService.signAccessToken(admin);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('contact, admin messages, and notifications', () => {
  test('validates contact submissions, strips HTML, notifies admin, and sends plain text', async () => {
    await Settings.create({ contact: { notificationEmail: 'owner@example.com' } });

    const response = await request(app)
      .post('/api/contact')
      .set('X-Forwarded-For', testIp)
      .send(contactBody({
        type: 'recruiter',
        message: '<p>Hello, I would like to discuss your work.</p>',
      }));

    expect(response.status).toBe(201);
    expect(response.body.data.message).toBe('Message sent successfully');
    const savedMessage = await Message.findOne({});
    expect(savedMessage).toEqual(expect.objectContaining({
      type: 'recruiter',
      status: 'new',
      message: 'Hello, I would like to discuss your work.',
    }));
    expect(await Notification.countDocuments({
      type: 'recruiter',
      entityId: savedMessage._id,
    })).toBe(1);
    expect(await AnalyticsEvent.countDocuments({
      type: 'contact_submit',
      target: 'recruiter',
    })).toBe(1);
    expect(mailTransport.sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'owner@example.com',
      subject: 'New recruiter enquiry: Portfolio question',
      text: expect.stringContaining('Hello, I would like to discuss your work.'),
    }));
    expect(mailTransport.sendMail.mock.calls[0][0]).not.toHaveProperty('html');
  });

  test('filled honeypot returns success without saving or emailing', async () => {
    const response = await request(app)
      .post('/api/contact')
      .set('X-Forwarded-For', testIp)
      .send({ website: 'https://spam.example.com' });

    expect(response.status).toBe(201);
    expect(await Message.countDocuments({})).toBe(0);
    expect(await Notification.countDocuments({})).toBe(0);
    expect(await AnalyticsEvent.countDocuments({})).toBe(0);
    expect(mailTransport.sendMail).not.toHaveBeenCalled();
  });

  test('owner email delivery failure does not fail or discard a contact submission', async () => {
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mailTransport.sendMail.mockRejectedValue(new Error('SMTP unavailable'));

    const response = await request(app)
      .post('/api/contact')
      .set('X-Forwarded-For', testIp)
      .send(contactBody());

    expect(response.status).toBe(201);
    expect(await Message.countDocuments({ status: 'new' })).toBe(1);
    expect(await Notification.countDocuments({})).toBe(1);
    expect(logError).toHaveBeenCalled();
  });

  test('rejects invalid public contact fields', async () => {
    const response = await request(app)
      .post('/api/contact')
      .set('X-Forwarded-For', testIp)
      .send(contactBody({ email: 'not-an-email', message: 'short' }));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(await Message.countDocuments({})).toBe(0);
  });

  test('limits contact submissions to five per IP per hour', async () => {
    const submitSpamTrap = () => request(app)
      .post('/api/contact')
      .set('X-Forwarded-For', testIp)
      .send(contactBody({ website: 'filled' }));

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await submitSpamTrap()).status).toBe(201);
    }
    const limited = await submitSpamTrap();

    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
    expect(await Message.countDocuments({})).toBe(0);
  });

  test('message inbox requires an admin and supports filters, pagination, and explicit status', async () => {
    await createMessage({ subject: 'React role inquiry', status: 'new' });
    const target = await createMessage({ subject: 'Vue developer role', status: 'read' });

    const unauthorized = await request(app).get('/api/admin/messages');
    expect(unauthorized.status).toBe(401);

    const filtered = await request(app)
      .get('/api/admin/messages?status=read&search=Vue&page=1&limit=1')
      .set(authHeader());
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.items).toHaveLength(1);
    expect(filtered.body.data.items[0]._id).toBe(target.id);
    expect(filtered.body.data.pagination).toEqual(expect.objectContaining({
      page: 1,
      limit: 1,
      total: 1,
      pages: 1,
    }));

    const detail = await request(app)
      .get(`/api/admin/messages/${target.id}`)
      .set(authHeader());
    expect(detail.status).toBe(200);
    expect((await Message.findById(target.id)).status).toBe('read');

    const updated = await request(app)
      .patch(`/api/admin/messages/${target.id}/status`)
      .set(authHeader())
      .send({ status: 'archived' });
    expect(updated.status).toBe(200);
    expect((await Message.findById(target.id)).status).toBe('archived');
  });

  test('reply delivery failure returns EMAIL_FAILED and leaves the message unchanged', async () => {
    const message = await createMessage();
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mailTransport.sendMail.mockRejectedValue(new Error('SMTP unavailable'));

    const response = await request(app)
      .post(`/api/admin/messages/${message.id}/reply`)
      .set(authHeader())
      .send({ body: '<p>Thanks for contacting me.</p>' });

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe('EMAIL_FAILED');
    const unchanged = await Message.findById(message.id);
    expect(unchanged.status).toBe('new');
    expect(unchanged.replies).toHaveLength(0);
    expect(logError).toHaveBeenCalled();
  });

  test('reply requires SMTP and records a plain-text reply only after successful delivery', async () => {
    const message = await createMessage();
    jest.spyOn(emailService, 'isConfigured').mockReturnValue(false);

    const unavailable = await request(app)
      .post(`/api/admin/messages/${message.id}/reply`)
      .set(authHeader())
      .send({ body: 'Thanks for contacting me.' });
    expect(unavailable.status).toBe(503);
    expect(unavailable.body.error.code).toBe('EMAIL_NOT_CONFIGURED');
    expect(mailTransport.sendMail).not.toHaveBeenCalled();
    expect((await Message.findById(message.id)).replies).toHaveLength(0);

    emailService.isConfigured.mockRestore();
    const sent = await request(app)
      .post(`/api/admin/messages/${message.id}/reply`)
      .set(authHeader())
      .send({ body: '<p>Thanks for contacting me.</p>' });

    expect(sent.status).toBe(200);
    expect(sent.body.data.status).toBe('replied');
    expect(sent.body.data.replies[0]).toEqual(expect.objectContaining({
      body: 'Thanks for contacting me.',
      sentBy: admin.id,
    }));
    expect(mailTransport.sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: 'visitor@example.com',
      text: 'Thanks for contacting me.',
    }));
    expect(mailTransport.sendMail.mock.calls[0][0]).not.toHaveProperty('html');
  });

  test('notifications can be listed, counted, marked individually, and marked all read', async () => {
    const unread = await Notification.create({
      type: 'contact',
      title: 'New contact',
      body: 'Question',
      link: '/admin/messages/1',
      entityId: new mongoose.Types.ObjectId(),
    });
    await Notification.create({
      type: 'recruiter',
      title: 'Recruiter enquiry',
      body: 'Opportunity',
      link: '/admin/messages/2',
      entityId: new mongoose.Types.ObjectId(),
      isRead: true,
    });

    expect((await request(app).get('/api/admin/notifications').set(authHeader())).status).toBe(200);
    const unreadCount = await request(app)
      .get('/api/admin/notifications/unread-count')
      .set(authHeader());
    expect(unreadCount.body.data.count).toBe(1);

    const marked = await request(app)
      .patch(`/api/admin/notifications/${unread.id}/read`)
      .set(authHeader());
    expect(marked.status).toBe(200);
    expect(marked.body.data.isRead).toBe(true);

    await Notification.create({
      type: 'contact',
      title: 'Another contact',
      body: 'Follow-up',
      link: '/admin/messages/3',
      entityId: new mongoose.Types.ObjectId(),
    });
    const markAll = await request(app)
      .patch('/api/admin/notifications/read-all')
      .set(authHeader());
    expect(markAll.status).toBe(200);
    expect(markAll.body.data.modifiedCount).toBe(1);
    expect(await Notification.countDocuments({ isRead: false })).toBe(0);
  });
});
