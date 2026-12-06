process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-content-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Skill = require('../models/Skill');
const Profile = require('../models/Profile');
const Settings = require('../models/Settings');
const Translation = require('../models/Translation');
const ContentVersion = require('../models/ContentVersion');
const ActivityLog = require('../models/ActivityLog');
const Project = require('../models/Project');
const Education = require('../models/Education');
const Certificate = require('../models/Certificate');
const Achievement = require('../models/Achievement');
const CareerMilestone = require('../models/CareerMilestone');
const Experience = require('../models/Experience');
const Blog = require('../models/Blog');
const assetService = require('../services/assetService');
const tokenService = require('../services/tokenService');
const versionService = require('../services/versionService');
const { loginLimiter } = require('../middleware/authRateLimiters');

let mongo;
let admin;
let accessToken;

async function createSkill(overrides = {}) {
  const response = await request(app)
    .post('/api/admin/skills')
    .set('Authorization', `Bearer ${accessToken}`)
    .send({
      name: 'React',
      category: 'frontend',
      level: 80,
      levelLabel: 'advanced',
      status: 'using',
      ...overrides,
    });
  return response;
}

async function createProject(overrides = {}) {
  return request(app)
    .post('/api/admin/projects')
    .set('Authorization', `Bearer ${accessToken}`)
    .send({
      title: { en: 'A+B Application' },
      category: 'web',
      status: 'completed',
      techStack: ['C++'],
      description: { en: 'Project description' },
      architecture: { en: 'Architecture details' },
      caseStudy: { en: 'Full case study' },
      ...overrides,
    });
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  loginLimiter.resetKey('198.51.100.1');
  await Promise.all([
    Admin.deleteMany({}),
    Skill.deleteMany({}),
    Profile.deleteMany({}),
    Settings.deleteMany({}),
    Translation.deleteMany({}),
    Project.deleteMany({}),
    Education.deleteMany({}),
    Certificate.deleteMany({}),
    Achievement.deleteMany({}),
    CareerMilestone.deleteMany({}),
    Experience.deleteMany({}),
    Blog.deleteMany({}),
    ContentVersion.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);
  admin = await Admin.create({
    name: 'Content Admin',
    email: 'content@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  accessToken = tokenService.signAccessToken(admin);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('content modules and reusable CRUD', () => {
  test('public skills show visible items immediately and never return hidden items', async () => {
    const visible = await createSkill();
    const hidden = await createSkill({ name: 'Hidden Skill', isVisible: false });

    expect(visible.status).toBe(201);
    expect(hidden.status).toBe(201);

    const publicResponse = await request(app).get('/api/skills?isVisible=false');
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.items.map((skill) => skill.name)).toEqual(['React']);

    const adminResponse = await request(app)
      .get('/api/admin/skills')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body.data.items).toHaveLength(2);
  });

  test('skill updates snapshot the previous state; delete and reorder work', async () => {
    const first = await createSkill();
    const second = await createSkill({ name: 'Node.js', category: 'backend', order: 1 });
    const firstId = first.body.data.item._id;
    const secondId = second.body.data.item._id;
    const authorization = `Bearer ${accessToken}`;

    const update = await request(app)
      .patch(`/api/admin/skills/${firstId}`)
      .set('Authorization', authorization)
      .set('X-Change-Note', 'Rename skill')
      .send({ name: 'React and TypeScript' });
    expect(update.status).toBe(200);

    const snapshot = await ContentVersion.findOne({ model: 'Skill', docId: firstId });
    expect(snapshot.version).toBe(1);
    expect(snapshot.data.name).toBe('React');
    expect(snapshot.changeNote).toBe('Rename skill');
    expect(snapshot.changedBy.equals(admin._id)).toBe(true);

    const reordered = await request(app)
      .patch('/api/admin/skills/reorder')
      .set('Authorization', authorization)
      .send({ items: [{ id: firstId, order: 2 }, { id: secondId, order: 0 }] });
    expect(reordered.status).toBe(200);
    expect(reordered.body.data.items.map((skill) => skill.name)).toEqual(['Node.js', 'React and TypeScript']);
    expect(await ContentVersion.countDocuments({ model: 'Skill', docId: firstId })).toBe(2);

    const rejected = await request(app)
      .patch('/api/admin/skills/reorder')
      .set('Authorization', authorization)
      .send({ items: [{ id: '000000000000000000000001', order: 0 }] });
    expect(rejected.status).toBe(400);
    expect(rejected.body.error.code).toBe('INVALID_REORDER_IDS');

    const removed = await request(app)
      .delete(`/api/admin/skills/${secondId}`)
      .set('Authorization', authorization);
    expect(removed.status).toBe(200);
    expect(await Skill.countDocuments({ _id: secondId })).toBe(0);
    expect(await ContentVersion.countDocuments({ model: 'Skill', docId: secondId })).toBe(2);
  });

  test('visibility toggle snapshots changes and sanitizes free text', async () => {
    const created = await createSkill({ name: '<b>React</b>' });
    const id = created.body.data.item._id;
    expect(created.body.data.item.name).toBe('React');
    expect((await request(app).get('/api/skills')).body.data.items).toHaveLength(1);

    const hidden = await request(app)
      .patch(`/api/admin/skills/${id}/visibility`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ isVisible: false });

    expect(hidden.status).toBe(200);
    expect(hidden.body.data.item.isVisible).toBe(false);
    expect((await request(app).get('/api/skills')).body.data.items).toHaveLength(0);
    expect(await ContentVersion.countDocuments({ model: 'Skill', docId: id })).toBe(1);
  });

  test('admin content routes require authentication and invalid object IDs return 400', async () => {
    expect((await request(app).get('/api/admin/skills')).status).toBe(401);
    expect((await request(app).get('/api/admin/profile')).status).toBe(401);

    const invalidId = await request(app)
      .get('/api/admin/skills/not-an-object-id')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(invalidId.status).toBe(400);
  });

  test('content admin routes block accounts that must change their password', async () => {
    admin.mustChangePassword = true;
    await admin.save();

    const response = await request(app)
      .get('/api/admin/skills')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('MUST_CHANGE_PASSWORD');
  });

  test('public profile is absent until saved and hides a private phone number', async () => {
    expect((await request(app).get('/api/profile')).status).toBe(404);

    const saved = await request(app)
      .put('/api/admin/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        fullName: '<strong>Alex Doe</strong>',
        headline: { en: '<b>Developer</b>' },
        phone: '+1 555 0100',
        showPhone: false,
      });

    expect(saved.status).toBe(200);
    expect(saved.body.data.profile.fullName).toBe('Alex Doe');
    expect((await request(app).get('/api/profile')).body.data.profile).not.toHaveProperty('phone');

    const updated = await request(app)
      .put('/api/admin/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        fullName: 'Alex Doe',
        headline: { en: 'Developer' },
        phone: '+1 555 0100',
        showPhone: true,
      });
    expect(updated.status).toBe(200);
    expect((await request(app).get('/api/profile')).body.data.profile.phone).toBe('+1 555 0100');
    expect(await Profile.countDocuments({})).toBe(1);

    const profileVersions = await ContentVersion.find({ model: 'Profile' });
    expect(profileVersions).toHaveLength(1);
    expect(profileVersions[0].data.showPhone).toBe(false);
  });

  test('public settings expose only the safe subset and updates are snapshotted', async () => {
    const defaults = await request(app).get('/api/settings/public');
    expect(defaults.status).toBe(200);
    expect(defaults.body.data.settings.theme.defaultMode).toBe('dark');
    expect(defaults.body.data.settings).not.toHaveProperty('contact');

    const updated = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        siteTitle: { en: '<b>Portfolio</b>' },
        contact: { notificationEmail: 'private@example.com' },
        aiSettings: {
          assistantName: 'Helper',
          extraInstructions: '<script>private prompt</script>Be concise',
          maxHistory: 5,
        },
        features: { aiAssistant: true },
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.settings.siteTitle.en).toBe('Portfolio');
    expect(updated.body.data.settings.aiSettings.extraInstructions).toBe('Be concise');
    expect(updated.body.data.settings).not.toHaveProperty('passwordHash');

    const publicSettings = await request(app).get('/api/settings/public');
    expect(publicSettings.status).toBe(200);
    expect(publicSettings.body.data.settings).not.toHaveProperty('contact');
    expect(publicSettings.body.data.settings.aiSettings).not.toHaveProperty('extraInstructions');
    expect(JSON.stringify(publicSettings.body)).not.toContain('private@example.com');
    expect(JSON.stringify(publicSettings.body)).not.toContain('private prompt');

    const secondUpdate = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ aiSettings: { maxHistory: 7 } });
    expect(secondUpdate.status).toBe(200);
    expect(secondUpdate.body.data.settings.aiSettings.assistantName).toBe('Helper');
    expect(await ContentVersion.countDocuments({ model: 'Settings' })).toBe(1);
  });

  test('translations validate languages and merge sanitized flat entries', async () => {
    expect((await request(app).get('/api/translations/fr')).status).toBe(400);

    const authorization = `Bearer ${accessToken}`;
    const first = await request(app)
      .put('/api/admin/translations/en')
      .set('Authorization', authorization)
      .send({ entries: { greeting: '<b>Hello</b>', 'profile.name': 'Name' } });
    expect(first.status).toBe(200);
    expect(first.body.data.entries.greeting).toBe('Hello');

    const second = await request(app)
      .put('/api/admin/translations/en')
      .set('Authorization', authorization)
      .send({
        entries: {
          greeting: 'Hi',
          'skills.title': 'Skills',
          long: `${'a'.repeat(497)}&`,
        },
      });
    expect(second.status).toBe(200);
    expect(second.body.data.entries).toEqual({
      greeting: 'Hi',
      'profile.name': 'Name',
      'skills.title': 'Skills',
      long: 'a'.repeat(497),
    });
    expect(await ContentVersion.countDocuments({ model: 'Translation' })).toBe(1);

    const invalidKey = await request(app)
      .put('/api/admin/translations/en')
      .set('Authorization', authorization)
      .send({ entries: { '$where': 'bad' } });
    expect(invalidKey.status).toBe(400);
  });

  test('content version history retains only the newest 20 snapshots', async () => {
    const skill = await Skill.create({
      name: 'Versioned',
      category: 'tools',
      level: 50,
      levelLabel: 'intermediate',
      status: 'learning',
    });

    for (let index = 0; index < 22; index += 1) {
      await versionService.snapshot(Skill.modelName, skill, admin._id);
    }

    const versions = await ContentVersion.find({
      model: 'Skill',
      docId: skill._id,
    }).sort({ version: 1 });
    expect(versions).toHaveLength(20);
    expect(versions[0].version).toBe(3);
    expect(versions[19].version).toBe(22);
  });

  test('projects use unique immutable slugs and public summaries omit detail fields', async () => {
    const first = await createProject();
    const second = await createProject();
    const hidden = await createProject({
      title: { en: 'Hidden project' },
      isVisible: false,
    });

    expect(first.status).toBe(201);
    expect(first.body.data.item.slug).toBe('ab-application');
    expect(second.body.data.item.slug).toBe('ab-application-2');
    expect(hidden.status).toBe(201);

    const publicResponse = await request(app).get('/api/projects?search=A%2BB');
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.items).toHaveLength(2);
    expect(publicResponse.body.data.items[0]).not.toHaveProperty('caseStudy');
    expect(publicResponse.body.data.items[0]).not.toHaveProperty('architecture');
    expect((await request(app).get(`/api/projects/${first.body.data.item.slug}`))
      .body.data.item.caseStudy.en).toBe('Full case study');
    expect((await request(app).get(`/api/projects/${hidden.body.data.item.slug}`)).status)
      .toBe(404);
  });

  test('project publication and public DTO allowlist hide drafts and private asset metadata', async () => {
    const draft = await request(app)
      .post('/api/admin/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: { en: 'Draft Project' },
        category: 'web',
        status: 'in-progress',
        publicationStatus: 'draft',
        isVisible: true,
      });
    expect(draft.status).toBe(201);
    expect(draft.body.data.item.publicationStatus).toBe('draft');

    expect((await request(app).get('/api/projects')).body.data.items).toHaveLength(0);

    const unsafe = await request(app)
      .post('/api/admin/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: { en: 'Unsafe URL Project' },
        category: 'web',
        status: 'completed',
        githubUrl: 'javascript:alert(1)',
      });
    expect(unsafe.status).toBe(400);

    const published = await request(app)
      .patch(`/api/admin/projects/${draft.body.data.item._id}/publication`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ publicationStatus: 'published' });
    expect(published.status).toBe(200);
    expect(published.body.data.item.publishedAt).toBeTruthy();

    const publicList = await request(app).get('/api/projects');
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.items).toHaveLength(1);
    expect(publicList.body.data.items[0]).not.toHaveProperty('publicationStatus');
    expect(publicList.body.data.items[0]).not.toHaveProperty('isVisible');

    const publicDetail = await request(app).get('/api/projects/draft-project');
    expect(publicDetail.status).toBe(200);
    expect(publicDetail.body.data.item).not.toHaveProperty('publicationStatus');
    expect(publicDetail.body.data.item).not.toHaveProperty('isVisible');

    const tenantLeak = await request(app)
      .get('/api/admin/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('x-tenant-id', 'other');
    expect(tenantLeak.status).toBe(400);
  });

  test('project admin CRUD supports update, reorder, visibility, and deletion', async () => {
    const first = await createProject();
    const second = await createProject({ title: { en: 'Second project' } });
    const authorization = `Bearer ${accessToken}`;
    const firstId = first.body.data.item._id;
    const secondId = second.body.data.item._id;

    const updated = await request(app)
      .patch(`/api/admin/projects/${firstId}`)
      .set('Authorization', authorization)
      .send({ title: { en: 'Renamed project' } });
    expect(updated.status).toBe(200);
    expect(updated.body.data.item.slug).toBe('ab-application');
    expect(await ContentVersion.countDocuments({ model: 'Project', docId: firstId })).toBe(1);

    const reordered = await request(app)
      .patch('/api/admin/projects/reorder')
      .set('Authorization', authorization)
      .send({ items: [{ id: firstId, order: 2 }, { id: secondId, order: 0 }] });
    expect(reordered.status).toBe(200);

    const hidden = await request(app)
      .patch(`/api/admin/projects/${secondId}/visibility`)
      .set('Authorization', authorization)
      .send({ isVisible: false });
    expect(hidden.status).toBe(200);
    expect((await request(app).get('/api/projects')).body.data.items)
      .toHaveLength(1);

    const removed = await request(app)
      .delete(`/api/admin/projects/${secondId}`)
      .set('Authorization', authorization);
    expect(removed.status).toBe(200);
    expect(await Project.countDocuments({ _id: secondId })).toBe(0);
  });

  test('education validates years, filters by level, sorts its timeline, and supports CRUD', async () => {
    const invalid = await request(app)
      .post('/api/admin/education')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        level: 'graduation',
        institution: 'Example University',
        startYear: 2022,
        endYear: 2021,
      });
    expect(invalid.status).toBe(400);

    const createEducation = (payload) => request(app)
      .post('/api/admin/education')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(payload);
    const earlier = await createEducation({
      level: 'graduation',
      institution: 'Example University',
      course: { en: '<b>Computer Science</b>' },
      startYear: 2018,
      endYear: null,
    });
    const later = await createEducation({
      level: 'graduation',
      institution: 'Example University',
      startYear: 2022,
      endYear: 2024,
      order: 0,
    });
    const school = await createEducation({
      level: 'school',
      institution: 'Example School',
      startYear: 2015,
      endYear: 2017,
      isVisible: false,
    });
    expect(earlier.status).toBe(201);
    expect(earlier.body.data.item.course.en).toBe('Computer Science');

    const publicResponse = await request(app).get('/api/education?level=graduation');
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.items.map((item) => item.startYear)).toEqual([2022, 2018]);
    expect((await request(app).get('/api/education?level=school')).body.data.items).toHaveLength(0);

    const id = later.body.data.item._id;
    const invalidUpdate = await request(app)
      .patch(`/api/admin/education/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ startYear: 2030 });
    expect(invalidUpdate.status).toBe(400);

    const updated = await request(app)
      .patch(`/api/admin/education/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ department: 'Engineering' });
    expect(updated.status).toBe(200);

    const adminList = await request(app)
      .get('/api/admin/education')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(adminList.body.data.items).toHaveLength(3);

    const removed = await request(app)
      .delete(`/api/admin/education/${school.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(removed.status).toBe(200);
  });

  test('certificates validate dates, search public issuer/title, and clean replaced/deleted assets', async () => {
    const invalid = await request(app)
      .post('/api/admin/certificates')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: { en: 'Cloud Certificate' },
        issuer: 'Cloud Academy',
        issueDate: '2024-01-01',
        expiryDate: '2023-12-31',
      });
    expect(invalid.status).toBe(400);

    const firstAsset = {
      url: 'https://res.cloudinary.com/demo/image/upload/certificate-a.jpg',
      publicId: 'portfolio/certificates/a',
      resourceType: 'image',
      format: 'jpg',
      bytes: 100,
      alt: 'Certificate image',
    };
    const secondAsset = {
      ...firstAsset,
      url: 'https://res.cloudinary.com/demo/image/upload/certificate-b.jpg',
      publicId: 'portfolio/certificates/b',
    };
    const pdf = {
      url: 'https://res.cloudinary.com/demo/image/upload/certificate.pdf',
      publicId: 'portfolio/certificates/certificate',
      resourceType: 'raw',
      format: 'pdf',
      bytes: 200,
    };
    const created = await request(app)
      .post('/api/admin/certificates')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: { en: '<b>Cloud Certificate</b>' },
        issuer: 'Cloud Academy',
        issueDate: '2024-01-01',
        expiryDate: '2026-01-01',
        image: firstAsset,
        file: pdf,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.item.title.en).toBe('Cloud Certificate');
    expect((await request(app).get('/api/certificates?q=Academy')).body.data.items)
      .toHaveLength(1);

    const hidden = await request(app)
      .post('/api/admin/certificates')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: { en: 'Hidden certificate' },
        issuer: 'Cloud Academy',
        issueDate: '2024-01-01',
        isVisible: false,
      });
    expect(hidden.status).toBe(201);
    expect((await request(app).get('/api/certificates')).body.data.items).toHaveLength(1);

    const replaceSpy = jest.spyOn(assetService, 'deleteReplacedAssets').mockResolvedValue();
    const update = await request(app)
      .patch(`/api/admin/certificates/${created.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ image: secondAsset });
    expect(update.status).toBe(200);
    expect(replaceSpy).toHaveBeenCalledWith(
      expect.objectContaining({ image: expect.objectContaining({ publicId: firstAsset.publicId }) }),
      expect.objectContaining({ image: expect.objectContaining({ publicId: secondAsset.publicId }) }),
    );

    const removeSpy = jest.spyOn(assetService, 'deleteAssetsBestEffort').mockResolvedValue();
    const removed = await request(app)
      .delete(`/api/admin/certificates/${created.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(removed.status).toBe(200);
    expect(removeSpy).toHaveBeenCalledWith(expect.objectContaining({
      file: expect.objectContaining({ publicId: pdf.publicId }),
    }));
    expect(await ContentVersion.countDocuments({
      model: 'Certificate',
      docId: created.body.data.item._id,
    })).toBe(2);
  });

  test('achievements validate dates, filter by type, hide private entries, and sort newest first', async () => {
    const invalid = await request(app)
      .post('/api/admin/achievements')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: { en: 'Invalid date' }, type: 'award', date: 'not-a-date' });
    expect(invalid.status).toBe(400);

    const createAchievement = (payload) => request(app)
      .post('/api/admin/achievements')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(payload);
    const older = await createAchievement({
      title: { en: 'Training milestone' },
      type: 'training',
      date: '2022-05-01',
    });
    const newer = await createAchievement({
      title: { en: 'Award milestone' },
      type: 'award',
      date: '2024-05-01',
    });
    const hidden = await createAchievement({
      title: { en: 'Hidden award' },
      type: 'award',
      date: '2025-01-01',
      isVisible: false,
    });
    expect(older.status).toBe(201);
    expect((await request(app).get('/api/achievements')).body.data.items.map((item) => item.title.en))
      .toEqual(['Award milestone', 'Training milestone']);
    expect((await request(app).get('/api/achievements?type=training')).body.data.items)
      .toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/admin/achievements/${older.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ organization: 'Example organization' });
    expect(updated.status).toBe(200);

    const adminList = await request(app)
      .get('/api/admin/achievements?type=award')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(adminList.body.data.items).toHaveLength(2);

    const removed = await request(app)
      .delete(`/api/admin/achievements/${newer.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(removed.status).toBe(200);
    expect(await Achievement.countDocuments({ _id: hidden.body.data.item._id })).toBe(1);
  });

  test('career milestones validate progress and target dates, filter by type, and support CRUD', async () => {
    const invalidProgress = await request(app)
      .post('/api/admin/career')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        type: 'currently_learning',
        title: { en: 'Advanced databases' },
        date: '2025-01-01',
      });
    expect(invalidProgress.status).toBe(400);

    const invalidTarget = await request(app)
      .post('/api/admin/career')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        type: 'upcoming_goal',
        title: { en: 'Complete certification' },
        date: '2025-01-01',
      });
    expect(invalidTarget.status).toBe(400);

    const createMilestone = (payload) => request(app)
      .post('/api/admin/career')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(payload);
    const learning = await createMilestone({
      type: 'currently_learning',
      title: { en: '<b>Advanced databases</b>' },
      description: { en: 'Study transactions' },
      progress: 45,
      date: '2025-01-01',
    });
    const course = await createMilestone({
      type: 'course_completed',
      title: { en: 'Completed API design' },
      date: '2024-06-01',
    });
    const upcoming = await createMilestone({
      type: 'upcoming_goal',
      title: { en: 'Complete certification' },
      date: '2025-01-01',
      targetDate: '2026-01-01',
      isVisible: false,
    });
    expect(learning.status).toBe(201);
    expect(learning.body.data.item.title.en).toBe('Advanced databases');
    expect((await request(app).get('/api/career?type=currently_learning')).body.data.items)
      .toHaveLength(1);
    expect((await request(app).get('/api/career')).body.data.items).toHaveLength(2);

    const updated = await request(app)
      .patch(`/api/admin/career/${learning.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ progress: 70 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.item.progress).toBe(70);
    expect(await ContentVersion.countDocuments({
      model: 'CareerMilestone',
      docId: learning.body.data.item._id,
    })).toBe(1);

    const adminList = await request(app)
      .get('/api/admin/career?type=upcoming_goal')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(adminList.body.data.items).toHaveLength(1);

    const removed = await request(app)
      .delete(`/api/admin/career/${course.body.data.item._id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(removed.status).toBe(200);
    expect(await CareerMilestone.countDocuments({ _id: upcoming.body.data.item._id })).toBe(1);
  });

  test('experience enforces current/date rules and orders current roles before recent history', async () => {
    const authorization = `Bearer ${accessToken}`;
    const createExperience = (payload) => request(app)
      .post('/api/admin/experience')
      .set('Authorization', authorization)
      .send(payload);
    const base = {
      type: 'work',
      organization: 'Example Corp',
      role: { en: 'Software Engineer' },
      startDate: '2020-01-01',
      isCurrent: false,
    };

    const currentWithEndDate = await createExperience({
      ...base,
      isCurrent: true,
      endDate: '2025-01-01',
    });
    const endBeforeStart = await createExperience({
      ...base,
      startDate: '2022-01-01',
      endDate: '2021-12-31',
    });
    const missingEndDate = await createExperience(base);
    expect(currentWithEndDate.status).toBe(400);
    expect(endBeforeStart.status).toBe(400);
    expect(missingEndDate.status).toBe(400);

    const current = await createExperience({
      ...base,
      organization: 'Current Corp',
      startDate: '2019-01-01',
      isCurrent: true,
      endDate: null,
      technologies: ['<b>Node.js</b>', 'MongoDB'],
    });
    const recent = await createExperience({
      ...base,
      organization: 'Recent Corp',
      startDate: '2023-01-01',
      endDate: '2024-01-01',
    });
    const hidden = await createExperience({
      ...base,
      organization: 'Hidden Corp',
      startDate: '2025-01-01',
      endDate: '2025-03-01',
      isVisible: false,
    });
    expect(current.status).toBe(201);
    expect(current.body.data.item.technologies).toEqual(['Node.js', 'MongoDB']);
    const publicResponse = await request(app).get('/api/experience');
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.data.items.map((item) => item.organization))
      .toEqual(['Current Corp', 'Recent Corp']);

    const invalidCurrentUpdate = await request(app)
      .patch(`/api/admin/experience/${recent.body.data.item._id}`)
      .set('Authorization', authorization)
      .send({ isCurrent: true });
    expect(invalidCurrentUpdate.status).toBe(400);

    const updated = await request(app)
      .patch(`/api/admin/experience/${current.body.data.item._id}`)
      .set('Authorization', authorization)
      .send({ responsibilities: [{ en: 'Lead delivery' }] });
    expect(updated.status).toBe(200);

    const adminList = await request(app)
      .get('/api/admin/experience')
      .set('Authorization', authorization);
    expect(adminList.body.data.items).toHaveLength(3);

    const removed = await request(app)
      .delete(`/api/admin/experience/${recent.body.data.item._id}`)
      .set('Authorization', authorization);
    expect(removed.status).toBe(200);
    expect(await Experience.countDocuments({ _id: hidden.body.data.item._id })).toBe(1);
  });

  test('blogs hide drafts and scheduled posts, compute reading time, and return related posts', async () => {
    const authorization = `Bearer ${accessToken}`;
    const createBlog = (payload) => request(app)
      .post('/api/admin/blogs')
      .set('Authorization', authorization)
      .send(payload);
    const longContent = Array(201).fill('technical').join(' ');
    const post = await createBlog({
      title: { en: 'Node.js Markdown Guide' },
      excerpt: { en: 'A practical guide' },
      content: { en: longContent },
      category: 'Engineering',
      tags: ['node', 'markdown'],
      status: 'published',
    });
    const relatedPosts = await Promise.all([
      createBlog({
        title: { en: 'Related in category' },
        content: { en: 'Category match' },
        category: 'Engineering',
        status: 'published',
      }),
      createBlog({
        title: { en: 'Related by tag' },
        content: { en: 'Tag match' },
        category: 'Tutorials',
        tags: ['node'],
        status: 'published',
      }),
      createBlog({
        title: { en: 'Another related post' },
        content: { en: 'Another category match' },
        category: 'Engineering',
        status: 'published',
      }),
      createBlog({
        title: { en: 'Fourth related post' },
        content: { en: 'A fourth match' },
        category: 'Engineering',
        status: 'published',
      }),
    ]);
    const draft = await createBlog({
      title: { en: 'Unpublished draft' },
      content: { en: 'Draft content' },
      category: 'Engineering',
    });
    const scheduled = await createBlog({
      title: { en: 'Future article' },
      content: { en: 'Not public yet' },
      category: 'Engineering',
      status: 'published',
      publishedAt: '2099-01-01T00:00:00.000Z',
    });

    expect(post.status).toBe(201);
    expect(post.body.data.item.slug).toBe('nodejs-markdown-guide');
    expect(post.body.data.item.readingTime).toBe(2);
    expect(post.body.data.item.publishedAt).toBeTruthy();
    expect(draft.status).toBe(201);
    expect(scheduled.status).toBe(201);

    const publicList = await request(app).get('/api/blogs?category=Engineering');
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.items.map((item) => item.slug))
      .not.toContain(draft.body.data.item.slug);
    expect(publicList.body.data.items.map((item) => item.slug))
      .not.toContain(scheduled.body.data.item.slug);
    expect((await request(app).get('/api/blogs?tag=node')).body.data.items)
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ slug: post.body.data.item.slug }),
        expect.objectContaining({ slug: relatedPosts[1].body.data.item.slug }),
      ]));

    const detail = await request(app).get(`/api/blogs/${post.body.data.item.slug}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.post.slug).toBe(post.body.data.item.slug);
    expect(detail.body.data.related).toHaveLength(3);
    expect(detail.body.data.related.map((item) => item.slug))
      .not.toContain(post.body.data.item.slug);
    expect((await request(app).get(`/api/blogs/${draft.body.data.item.slug}`)).status)
      .toBe(404);

    const publishedDraft = await request(app)
      .patch(`/api/admin/blogs/${draft.body.data.item._id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'published' });
    expect(publishedDraft.status).toBe(200);
    expect(publishedDraft.body.data.item.publishedAt).toBeTruthy();
  });
});
