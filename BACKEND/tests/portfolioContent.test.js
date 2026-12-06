process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'portfolio-content-test-secret';

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Profile = require('../models/Profile');
const Testimonial = require('../models/Testimonial');
const Service = require('../models/Service');
const CustomSection = require('../models/CustomSection');
const tokenService = require('../services/tokenService');

let mongo;
let admin;
let authorization;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  admin = await Admin.create({
    name: 'Content Admin',
    email: 'content@example.com',
    passwordHash: await bcrypt.hash('ValidPassword123', 4),
    role: 'superadmin',
  });
  authorization = `Bearer ${tokenService.signAccessToken(admin)}`;
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Profile.deleteMany({}),
    Testimonial.deleteMany({}),
    Service.deleteMany({}),
    CustomSection.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('portfolio content modules', () => {
  test('profile publishes only public profile and SEO fields', async () => {
    await Profile.create({
      singletonKey: 'profile',
      fullName: 'Portfolio Owner',
      email: 'owner@example.com',
      phone: '+91 99999 99999',
      showPhone: false,
      seo: {
        title: { en: 'Portfolio SEO Title' },
        description: { en: 'Portfolio SEO Description' },
        keywords: ['portfolio', 'developer'],
      },
    });

    const publicProfile = await request(app).get('/api/profile');
    expect(publicProfile.status).toBe(200);
    expect(publicProfile.body.data.profile).not.toHaveProperty('phone');
    expect(publicProfile.body.data.profile).not.toHaveProperty('singletonKey');
    expect(publicProfile.body.data.profile.seo.title.en).toBe('Portfolio SEO Title');

    const updated = await request(app)
      .put('/api/admin/profile')
      .set('Authorization', authorization)
      .send({
        fullName: 'Portfolio Owner',
        showPhone: true,
        phone: '+91 88888 88888',
        seo: {
          title: { en: 'Updated SEO Title' },
          description: { en: 'Updated SEO Description' },
          keywords: ['react', 'node'],
        },
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.seo.title.en).toBe('Updated SEO Title');
    expect((await request(app).get('/api/profile')).body.data.profile.phone)
      .toBe('+91 88888 88888');
  });

  test('testimonial CRUD validates data, enforces publishing and visibility, and paginates', async () => {
    const unauthorized = await request(app).post('/api/admin/testimonials').send({
      name: 'Unauthorized',
      quote: { en: 'Not allowed' },
    });
    expect(unauthorized.status).toBe(401);

    const invalid = await request(app)
      .post('/api/admin/testimonials')
      .set('Authorization', authorization)
      .send({ name: 'A', quote: { en: 'Short' }, rating: 6 });
    expect(invalid.status).toBe(400);

    const first = await request(app)
      .post('/api/admin/testimonials')
      .set('Authorization', authorization)
      .send({
        name: 'Test Person',
        role: { en: 'Engineering Manager' },
        company: 'Example',
        quote: { en: 'Excellent portfolio work.' },
        rating: 5,
        status: 'published',
        isVisible: true,
        order: 1,
      });
    expect(first.status).toBe(201);

    await Testimonial.create({
      name: 'Hidden',
      quote: { en: 'Should not appear publicly.' },
      status: 'draft',
      isVisible: true,
      order: 0,
    });

    const publicList = await request(app).get('/api/testimonials?page=1&limit=10');
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.items).toHaveLength(1);
    expect(publicList.body.data.items[0]).not.toHaveProperty('status');
    expect(publicList.body.data.items[0]).not.toHaveProperty('isVisible');
    expect(publicList.body.data.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      pages: 1,
    });

    const reordered = await request(app)
      .patch('/api/admin/testimonials/reorder')
      .set('Authorization', authorization)
      .send({
        items: [{ id: first.body.data.item._id, order: 3 }],
      });
    expect(reordered.status).toBe(200);

    const hidden = await request(app)
      .patch(`/api/admin/testimonials/${first.body.data.item._id}/visibility`)
      .set('Authorization', authorization)
      .send({ isVisible: false });
    expect(hidden.status).toBe(200);
    expect((await request(app).get('/api/testimonials')).body.data.items).toHaveLength(0);
  });

  test('services and custom sections use published-public and owner-admin boundaries', async () => {
    const service = await request(app)
      .post('/api/admin/services')
      .set('Authorization', authorization)
      .send({
        title: { en: 'Backend Development' },
        summary: { en: 'API and database engineering.' },
        status: 'published',
        isVisible: true,
        order: 2,
      });
    expect(service.status).toBe(201);
    expect(service.body.data.item.slug).toBe('backend-development');

    const draftSection = await request(app)
      .post('/api/admin/sections')
      .set('Authorization', authorization)
      .send({
        key: 'availability',
        title: { en: 'Availability' },
        content: { en: 'Available for new work.' },
        status: 'draft',
        isVisible: true,
        order: 1,
      });
    expect(draftSection.status).toBe(201);
    expect((await request(app).get('/api/sections')).body.data.items).toHaveLength(0);

    const publishedSection = await request(app)
      .patch(`/api/admin/sections/${draftSection.body.data.item._id}/status`)
      .set('Authorization', authorization)
      .send({ status: 'published' });
    expect(publishedSection.status).toBe(200);

    const publicService = await request(app).get('/api/services/backend-development');
    expect(publicService.status).toBe(200);
    expect(publicService.body.data.item).not.toHaveProperty('status');

    const publicSection = await request(app).get('/api/sections/availability');
    expect(publicSection.status).toBe(200);
    expect(publicSection.body.data.item).not.toHaveProperty('status');
    expect(publicSection.body.data.item).not.toHaveProperty('isVisible');

    const hiddenService = await request(app)
      .patch(`/api/admin/services/${service.body.data.item._id}/visibility`)
      .set('Authorization', authorization)
      .send({ isVisible: false });
    expect(hiddenService.status).toBe(200);
    expect((await request(app).get('/api/services/backend-development')).status).toBe(404);

    const deleted = await request(app)
      .delete(`/api/admin/sections/${draftSection.body.data.item._id}`)
      .set('Authorization', authorization);
    expect(deleted.status).toBe(200);
    expect(await CustomSection.countDocuments({ _id: draftSection.body.data.item._id })).toBe(0);
  });
});
