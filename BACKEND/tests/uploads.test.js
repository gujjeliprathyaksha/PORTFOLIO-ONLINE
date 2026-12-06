process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-only-upload-secret';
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

const { Writable } = require('stream');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const cloudinary = require('cloudinary').v2;
const app = require('../app');
const Admin = require('../models/Admin');
const tokenService = require('../services/tokenService');

let mongo;
let authorization;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  await Admin.deleteMany({});
  const admin = await Admin.create({
    name: 'Upload Admin',
    email: 'upload@example.com',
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
          secure_url: 'https://res.cloudinary.com/demo/image/upload/sample.png',
          public_id: 'portfolio/projects/sample',
          resource_type: 'image',
          format: 'png',
          bytes: 3,
        });
        done();
      },
    })
  ));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('admin uploads', () => {
  test('rejects unsafe file names and workspace selectors', async () => {
    const unsafeName = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .field('folder', 'projects')
      .attach('file', Buffer.from([0xff, 0xd8, 0xff]), {
        filename: `${'x'.repeat(256)}.jpg`,
        contentType: 'image/jpeg',
      });
    expect(unsafeName.status).toBe(400);
    expect(unsafeName.body.error.code).toBe('INVALID_FILE_NAME');

    const tenantLeak = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .set('x-tenant-id', 'other')
      .field('folder', 'projects')
      .attach('file', Buffer.from([0xff, 0xd8, 0xff]), {
        filename: 'safe.jpg',
        contentType: 'image/jpeg',
      });
    expect(tenantLeak.status).toBe(400);
  });

  test('validates signatures and rejects unsupported MIME types', async () => {
    const fakePng = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .field('folder', 'projects')
      .attach('file', Buffer.from('not a PNG'), {
        filename: 'renamed.png',
        contentType: 'image/png',
      });

    expect(fakePng.status).toBe(415);
    expect(fakePng.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');

    const unsupported = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .field('folder', 'projects')
      .attach('file', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    expect(unsupported.status).toBe(415);
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  test('enforces image size limits and uploads a valid image to the selected folder', async () => {
    const oversized = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .field('folder', 'projects')
      .attach('file', Buffer.concat([
        Buffer.from([0xff, 0xd8, 0xff]),
        Buffer.alloc(5 * 1024 * 1024 - 2),
      ]), {
        filename: 'large.jpg',
        contentType: 'image/jpeg',
      });
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe('FILE_TOO_LARGE');

    const uploaded = await request(app)
      .post('/api/admin/uploads')
      .set('Authorization', authorization)
      .field('folder', 'projects')
      .attach('file', Buffer.from([0xff, 0xd8, 0xff]), {
        filename: 'sample.jpg',
        contentType: 'image/jpeg',
      });

    expect(uploaded.status).toBe(201);
    expect(uploaded.body.data).toEqual({
      url: 'https://res.cloudinary.com/demo/image/upload/sample.png',
      publicId: 'portfolio/projects/sample',
      resourceType: 'image',
      format: 'png',
      bytes: 3,
    });
    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
      { resource_type: 'auto', folder: 'portfolio/projects' },
      expect.any(Function),
    );
  });

  test('only deletes Cloudinary assets under the portfolio prefix', async () => {
    const invalid = await request(app)
      .delete('/api/admin/uploads')
      .set('Authorization', authorization)
      .send({ publicId: 'other/sample', resourceType: 'image' });
    expect(invalid.status).toBe(400);

    cloudinary.uploader.destroy.mockResolvedValue({ result: 'ok' });
    const deleted = await request(app)
      .delete('/api/admin/uploads')
      .set('Authorization', authorization)
      .send({ publicId: 'portfolio/projects/sample', resourceType: 'image' });

    expect(deleted.status).toBe(200);
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith(
      'portfolio/projects/sample',
      { resource_type: 'image' },
    );
  });
});
