process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-dashboard-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');

const app = require('../app');
const ActivityLog = require('../models/ActivityLog');
const Admin = require('../models/Admin');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const CareerMilestone = require('../models/CareerMilestone');
const GithubConnection = require('../models/GithubConnection');
const { JobApplication } = require('../models/JobApplication');
const Notification = require('../models/Notification');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Resume = require('../models/Resume');
const Settings = require('../models/Settings');
const Skill = require('../models/Skill');
const tokenService = require('../services/tokenService');

let mongo;
let admin;
let accessToken;

function authHeader(token = accessToken) {
  return { Authorization: `Bearer ${token}` };
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  await Promise.all([
    ActivityLog.deleteMany({}),
    Admin.deleteMany({}),
    AnalyticsEvent.deleteMany({}),
    CareerMilestone.deleteMany({}),
    GithubConnection.deleteMany({}),
    JobApplication.deleteMany({}),
    Notification.deleteMany({}),
    Profile.deleteMany({}),
    Project.deleteMany({}),
    Resume.deleteMany({}),
    Settings.deleteMany({}),
    Skill.deleteMany({}),
  ]);
  admin = await Admin.create({
    name: 'Dashboard Admin',
    email: 'dashboard@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'admin',
  });
  accessToken = tokenService.signAccessToken(admin);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('admin dashboard summary', () => {
  test('returns a consistent empty state for an authenticated admin', async () => {
    const response = await request(app)
      .get('/api/admin/dashboard/summary')
      .set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      profile: null,
      profileCompletionPercent: null,
      projects: { total: 0, published: 0, draft: 0, visible: 0 },
      skills: { total: 0 },
      github: { configured: false, status: 'not_configured' },
      analytics: { pageViews: 0 },
      recentActivity: [],
      notifications: { unreadCount: 0 },
      career: { jobApplications: 0, upcomingInterviews: 0, milestones: 0 },
      resume: { totalVersions: 0, activeVersion: null },
    });
    expect(response.body.data.analytics.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(response.body.data.analytics.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const from = Date.parse(`${response.body.data.analytics.from}T00:00:00.000Z`);
    const to = Date.parse(`${response.body.data.analytics.to}T00:00:00.000Z`);
    expect(to - from).toBe(29 * 24 * 60 * 60 * 1000);
  });

  test('aggregates stored data and returns only approved summary fields', async () => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const firstIncludedDay = new Date(
      Date.parse(`${today}T00:00:00.000Z`) - (29 * 24 * 60 * 60 * 1000),
    ).toISOString().slice(0, 10);
    const firstExcludedDay = new Date(
      Date.parse(`${today}T00:00:00.000Z`) - (30 * 24 * 60 * 60 * 1000),
    ).toISOString().slice(0, 10);
    const entityId = new mongoose.Types.ObjectId();
    await Promise.all([
      Profile.create({
        fullName: 'Portfolio Owner',
        headline: { en: 'Engineer' },
        summary: { en: 'Builds software' },
        email: 'private@example.com',
        phone: 'private-phone',
      }),
      Project.create([
        {
          title: { en: 'Published' },
          slug: 'published-project',
          category: 'web',
          status: 'completed',
          publicationStatus: 'published',
        },
        {
          title: { en: 'Draft' },
          slug: 'draft-project',
          category: 'web',
          status: 'in-progress',
          publicationStatus: 'draft',
        },
        {
          title: { en: 'Hidden published' },
          slug: 'hidden-published-project',
          category: 'web',
          status: 'completed',
          isVisible: false,
          publicationStatus: 'published',
        },
      ]),
      Skill.create({
        name: 'Node.js',
        category: 'backend',
        level: 80,
        levelLabel: 'advanced',
        status: 'using',
      }),
      Settings.create({ singletonKey: 'site', githubUsername: 'portfolio-owner' }),
      GithubConnection.create({
        singletonKey: 'github',
        username: 'portfolio-owner',
        status: 'connected',
        lastSyncAt: now,
        rateLimitRemaining: 42,
      }),
      AnalyticsEvent.create([
        { workspaceId: 'single-owner', type: 'page_view', day: today },
        { workspaceId: 'single-owner', type: 'page_view', day: firstIncludedDay },
        { workspaceId: 'single-owner', type: 'page_view', day: firstExcludedDay },
        { workspaceId: 'another-workspace', type: 'page_view', day: today },
      ]),
      ActivityLog.create([
        {
          workspaceId: 'single-owner',
          actor: admin._id,
          action: 'project_created',
          entityType: 'project',
          entityId,
          meta: { secret: 'must not be returned' },
          ip: '192.0.2.1',
          userAgent: 'test-agent',
        },
        {
          workspaceId: 'another-workspace',
          action: 'private_action',
          entityType: 'admin',
        },
      ]),
      Notification.create([
        {
          workspaceId: 'single-owner',
          type: 'message',
          title: 'New message',
          body: 'A new message arrived',
          link: '/admin/messages',
          entityId,
          isRead: false,
        },
        {
          workspaceId: 'another-workspace',
          type: 'message',
          title: 'Other workspace',
          body: 'Not visible',
          link: '/admin/messages',
          entityId,
          isRead: false,
        },
      ]),
      Resume.create({
        title: 'Backend Engineer',
        versionLabel: 'v1',
        isActive: true,
        file: {
          url: 'https://assets.example/resume.pdf',
          publicId: 'portfolio/resumes/resume',
          resourceType: 'raw',
          format: 'pdf',
          bytes: 1200,
        },
      }),
      JobApplication.create([
        { company: 'A', role: 'Engineer', status: 'saved' },
        {
          company: 'B',
          role: 'Engineer',
          status: 'interview',
          interviewAt: new Date(now.getTime() + 60 * 60 * 1000),
        },
      ]),
      CareerMilestone.create({
        type: 'currently_learning',
        title: { en: 'Databases' },
        date: now,
        progress: 35,
      }),
    ]);

    const response = await request(app)
      .get('/api/admin/dashboard/summary')
      .set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      profile: {
        fullName: 'Portfolio Owner',
        headline: { en: 'Engineer' },
        summary: { en: 'Builds software' },
      },
      projects: { total: 3, published: 2, draft: 1, visible: 2 },
      skills: { total: 1 },
      github: { configured: true, status: 'connected', rateLimitRemaining: 42 },
      analytics: { pageViews: 2 },
      recentActivity: [{
        action: 'project_created',
        entityType: 'project',
      }],
      notifications: { unreadCount: 1 },
      career: { jobApplications: 2, upcomingInterviews: 1, milestones: 1 },
      resume: {
        totalVersions: 1,
        activeVersion: {
          title: 'Backend Engineer',
          versionLabel: 'v1',
        },
      },
    });
    expect(response.body.data.profile).not.toHaveProperty('email');
    expect(response.body.data.profile).not.toHaveProperty('phone');
    expect(response.body.data.recentActivity[0]).not.toHaveProperty('meta');
    expect(response.body.data.recentActivity[0]).not.toHaveProperty('ip');
    expect(response.body.data.recentActivity[0]).not.toHaveProperty('userAgent');
  });

  test('requires an authenticated admin and rejects client workspace selectors', async () => {
    const unauthenticated = await request(app)
      .get('/api/admin/dashboard/summary');
    expect(unauthenticated.status).toBe(401);

    const clientSelectedWorkspace = await request(app)
      .get('/api/admin/dashboard/summary?workspaceId=another-workspace')
      .set(authHeader());
    expect(clientSelectedWorkspace.status).toBe(400);
    expect(clientSelectedWorkspace.body.error.code).toBe('WORKSPACE_SELECTOR_NOT_ALLOWED');
  });
});
