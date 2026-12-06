process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-resume-secret';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
      destroy: jest.fn(),
    },
  },
}));

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { Writable } = require('stream');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const cloudinary = require('cloudinary').v2;
const app = require('../app');
const Admin = require('../models/Admin');
const Resume = require('../models/Resume');
const Profile = require('../models/Profile');
const Settings = require('../models/Settings');
const Education = require('../models/Education');
const Experience = require('../models/Experience');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Certificate = require('../models/Certificate');
const tokenService = require('../services/tokenService');
const assetService = require('../services/assetService');
const resumePdfService = require('../services/resumePdfService');

let mongo;
let authorization;

const resumeFile = (name) => ({
  url: `https://res.cloudinary.com/demo/raw/upload/${name}.pdf`,
  publicId: `portfolio/resumes/${name}`,
  resourceType: 'raw',
  format: 'pdf',
  bytes: 1024,
});

function parsePdf(response, callback) {
  const chunks = [];
  response.on('data', (chunk) => chunks.push(chunk));
  response.on('end', () => callback(null, Buffer.concat(chunks)));
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Admin.deleteMany({}),
    Resume.deleteMany({}),
    Profile.deleteMany({}),
    Settings.deleteMany({}),
    Education.deleteMany({}),
    Experience.deleteMany({}),
    Skill.deleteMany({}),
    Project.deleteMany({}),
    Certificate.deleteMany({}),
  ]);
  const admin = await Admin.create({
    name: 'Resume Admin',
    email: 'resume@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${tokenService.signAccessToken(admin)}`;
  cloudinary.uploader.upload_stream.mockReset();
  cloudinary.uploader.destroy.mockReset();
  cloudinary.uploader.upload_stream.mockImplementation((_options, callback) => (
    new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
      final(done) {
        callback(null, {
          secure_url: 'https://res.cloudinary.com/demo/raw/upload/resume.pdf',
          public_id: 'portfolio/resumes/uploaded-resume',
          resource_type: 'raw',
          format: 'pdf',
          bytes: 18,
        });
        done();
      },
    })
  ));
  cloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('resume versions and PDF generator', () => {
  test('activates only one resume and prevents deleting the active version', async () => {
    expect((await request(app).get('/api/resume')).status).toBe(404);

    const uploaded = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .field('folder', 'resumes')
      .attach('file', Buffer.from('%PDF-1.7\nResume contents'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.data.publicId).toBe('portfolio/resumes/uploaded-resume');

    const first = await request(app)
      .post('/api/admin/resumes')
      .set('Authorization', authorization)
      .send({ title: 'Resume 2025', versionLabel: '2025', file: uploaded.body.data });
    const second = await request(app)
      .post('/api/admin/resumes')
      .set('Authorization', authorization)
      .send({ title: 'Resume 2026', versionLabel: '2026', file: resumeFile('resume-2026') });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect((await Resume.countDocuments({ isActive: true }))).toBe(0);

    const firstId = first.body.data.item._id;
    const secondId = second.body.data.item._id;
    const activatedFirst = await request(app)
      .patch(`/api/admin/resumes/${firstId}/activate`)
      .set('Authorization', authorization);
    expect(activatedFirst.status).toBe(200);
    expect(await Resume.countDocuments({ isActive: true })).toBe(1);

    const activatedSecond = await request(app)
      .patch(`/api/admin/resumes/${secondId}/activate`)
      .set('Authorization', authorization);
    expect(activatedSecond.status).toBe(200);
    expect(await Resume.countDocuments({ isActive: true })).toBe(1);

    const publicResume = await request(app).get('/api/resume');
    expect(publicResume.status).toBe(200);
    expect(publicResume.body.data).toMatchObject({
      url: resumeFile('resume-2026').url,
      versionLabel: '2026',
    });

    const cannotDeleteActive = await request(app)
      .delete(`/api/admin/resumes/${secondId}`)
      .set('Authorization', authorization);
    expect(cannotDeleteActive.status).toBe(409);
    expect(cannotDeleteActive.body.error.code).toBe('CONFLICT');

    jest.spyOn(assetService, 'deleteAssetsBestEffort').mockResolvedValue();
    const deletedInactive = await request(app)
      .delete(`/api/admin/resumes/${firstId}`)
      .set('Authorization', authorization);
    expect(deletedInactive.status).toBe(200);
    expect(await Resume.countDocuments({})).toBe(1);
  });

  test('streams a valid PDF with the selected template and download headers', async () => {
    await Profile.create({
      fullName: 'Alex Example',
      headline: { en: 'Software Engineer' },
      summary: { en: 'Builds reliable applications.' },
      email: 'alex@example.com',
      phone: '+1 555 0100',
    });
    await Settings.create({ resume: { showEmail: false, showPhone: false } });
    await Education.create({
      level: 'graduation',
      institution: 'Example University',
      course: { en: 'Computer Science' },
      startYear: 2020,
      endYear: 2024,
    });
    await Experience.create({
      type: 'work',
      organization: 'Example Corp',
      role: { en: 'Software Engineer' },
      startDate: '2024-01-01',
      endDate: null,
      isCurrent: true,
      responsibilities: Array.from({ length: 40 }, (_value, index) => ({
        en: `Delivered engineering initiative ${index + 1} with measurable improvements. `.repeat(6),
      })),
    });
    await Skill.create({
      name: 'Node.js',
      category: 'backend',
      level: 90,
      levelLabel: 'expert',
      status: 'using',
    });
    await Project.create({
      title: { en: 'Portfolio API' },
      slug: 'portfolio-api',
      category: 'web',
      status: 'completed',
      isFeatured: true,
      techStack: ['Express'],
    });
    await Certificate.create({
      title: { en: 'Backend Certificate' },
      issuer: 'Example Academy',
      issueDate: '2025-01-01',
    });

    const response = await request(app)
      .get('/api/resume/generate?template=modern')
      .buffer(true)
      .parse(parsePdf);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/pdf/);
    expect(response.headers['content-disposition']).toBe('attachment; filename=resume.pdf');
    expect(response.body.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(response.body.toString('ascii').includes('%%EOF')).toBe(true);
    const pageCount = Number(response.body.toString('latin1').match(/\/Count (\d+)/)[1]);
    expect(pageCount).toBeGreaterThan(1);

    const data = await resumePdfService.loadResumeData();
    const writtenText = [];
    const fakeDocument = {
      page: { height: 842, margins: { bottom: 48 } },
      y: 48,
      addPage() {
        this.y = 48;
      },
      fillColor() {
        return this;
      },
      font() {
        return this;
      },
      fontSize() {
        return this;
      },
      moveDown() {
        this.y += 8;
        return this;
      },
      text(text) {
        writtenText.push(String(text));
        this.y += 20;
        return this;
      },
    };
    resumePdfService.buildResume(fakeDocument, data, 'minimal');
    expect(writtenText.join(' ')).toContain('Alex Example');
    expect(writtenText.join(' ')).not.toContain('alex@example.com');
    expect(writtenText.join(' ')).not.toContain('+1 555 0100');

    const invalidTemplate = await request(app).get('/api/resume/generate?template=other');
    expect(invalidTemplate.status).toBe(400);
  });
});
