process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'workspace-content-test-secret';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-key';
process.env.CLOUDINARY_API_SECRET = 'test-secret';
process.env.CLOUDINARY_AUTH_TOKEN_KEY = 'test-auth-token-key';
delete process.env.REDIS_URL;

const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../app');
const Admin = require('../models/Admin');
const Workspace = require('../models/Workspace');
const Project = require('../models/Project');
const {
  WorkspaceAchievement,
  WorkspaceAsset,
  WorkspaceCertificate,
  WorkspaceConnectedAccount,
  WorkspaceContactMessage,
  WorkspaceEducation,
  WorkspaceExperience,
  WorkspaceGithubConnection,
  WorkspaceProfile,
  WorkspaceProject,
  WorkspaceResume,
  WorkspaceSettings,
  WorkspaceSkill,
} = require('../models/workspaceScopedModels');
const tokenService = require('../services/tokenService');
const cloudinaryService = require('../services/cloudinaryService');
const githubService = require('../services/githubService');

let mongo;

async function createOwner(email, name = 'Workspace Owner') {
  const admin = await Admin.create({
    name,
    email,
    passwordHash: 'test-password-hash',
    role: 'workspace-owner',
    mustChangePassword: false,
  });
  const workspace = await Workspace.create({ _id: admin._id });
  workspace.publicSlug = email.split('@')[0];
  await workspace.save();
  return {
    admin,
    workspace,
    token: tokenService.signAccessToken(admin),
  };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createProject(token, title) {
  return request(app)
    .post('/api/workspace/content/projects')
    .set(auth(token))
    .send({
      title: { en: title },
      category: 'backend',
      status: 'completed',
    });
}

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
}, 120000);

beforeEach(async () => {
  await Promise.all([
    Admin.deleteMany({}),
    Workspace.deleteMany({}),
    Project.deleteMany({}),
    WorkspaceAchievement.deleteMany({}),
    WorkspaceAsset.deleteMany({}),
    WorkspaceCertificate.deleteMany({}),
    WorkspaceConnectedAccount.deleteMany({}),
    WorkspaceContactMessage.deleteMany({}),
    WorkspaceEducation.deleteMany({}),
    WorkspaceExperience.deleteMany({}),
    WorkspaceGithubConnection.deleteMany({}),
    WorkspaceProfile.deleteMany({}),
    WorkspaceProject.deleteMany({}),
    WorkspaceResume.deleteMany({}),
    WorkspaceSettings.deleteMany({}),
    WorkspaceSkill.deleteMany({}),
  ]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('workspace-scoped portfolio content', () => {
  test('scopes CRUD and reorder operations to the authenticated workspace', async () => {
    const first = await createOwner('first-owner@example.com', 'First Owner');
    const second = await createOwner('second-owner@example.com', 'Second Owner');
    const firstCreated = await createProject(first.token, 'First Project');
    const secondCreated = await createProject(second.token, 'Second Project');

    expect(firstCreated.status).toBe(201);
    expect(firstCreated.body.data.item.isVisible).toBe(false);
    expect(firstCreated.body.data.item.publicationStatus).toBe('draft');
    expect(secondCreated.status).toBe(201);

    const firstList = await request(app)
      .get('/api/workspace/content/projects')
      .set(auth(first.token));
    const secondList = await request(app)
      .get('/api/workspace/content/projects')
      .set(auth(second.token));
    expect(firstList.body.data.items.map((item) => item.title.en)).toEqual(['First Project']);
    expect(secondList.body.data.items.map((item) => item.title.en)).toEqual(['Second Project']);

    const foreignId = firstCreated.body.data.item._id;
    expect((await request(app)
      .get(`/api/workspace/content/projects/${foreignId}`)
      .set(auth(second.token))).status).toBe(404);
    expect((await request(app)
      .patch(`/api/workspace/content/projects/${foreignId}`)
      .set(auth(second.token))
      .send({ title: { en: 'Stolen update' } })).status).toBe(404);
    expect((await request(app)
      .delete(`/api/workspace/content/projects/${foreignId}`)
      .set(auth(second.token))).status).toBe(404);
    expect((await request(app)
      .put('/api/workspace/content/projects/reorder')
      .set(auth(second.token))
      .send({ items: [{ id: foreignId, order: 0 }] })).status).toBe(404);

    expect((await request(app)
      .patch(`/api/workspace/content/projects/${secondCreated.body.data.item._id}`)
      .set(auth(second.token))
      .send({ title: { en: 'Published without approval' }, publicationStatus: 'published' }))
      .status).toBe(400);
    expect((await request(app)
      .post('/api/workspace/content/projects')
      .set(auth(first.token))
      .send({
        title: { en: 'Client Scope' },
        category: 'backend',
        status: 'completed',
        workspaceId: second.workspace.id,
      })).status).toBe(400);
  });

  test('provides isolated CRUD for skills, education, experience, certificates, achievements, and accounts', async () => {
    const first = await createOwner('crud-owner@example.com', 'CRUD Owner');
    const second = await createOwner('other-crud-owner@example.com', 'Other CRUD Owner');
    const resources = [
      {
        path: 'skills',
        body: {
          name: 'Node.js',
          category: 'backend',
          level: 80,
          levelLabel: 'advanced',
          status: 'using',
        },
        update: { name: 'Node.js Updated' },
      },
      {
        path: 'education',
        body: { level: 'graduation', institution: 'Example University', startYear: 2020 },
        update: { department: 'Engineering' },
      },
      {
        path: 'experience',
        body: {
          type: 'work',
          organization: 'Example Inc',
          role: { en: 'Engineer' },
          startDate: '2024-01-01',
          isCurrent: true,
        },
        update: { location: 'Remote' },
      },
      {
        path: 'certificates',
        body: {
          title: { en: 'Cloud Certificate' },
          issuer: 'Example Issuer',
          issueDate: '2024-02-01',
        },
        update: { category: 'cloud' },
      },
      {
        path: 'achievements',
        body: {
          title: { en: 'Hackathon Finalist' },
          type: 'hackathon',
          date: '2024-03-01',
        },
        update: { organization: 'Example Hackathon' },
      },
      {
        path: 'social-accounts',
        body: {
          platform: 'github',
          username: 'crud-owner',
          profileUrl: 'https://github.com/crud-owner',
        },
        update: { username: 'crud-owner-updated' },
      },
    ];

    for (const resource of resources) {
      const created = await request(app)
        .post(`/api/workspace/content/${resource.path}`)
        .set(auth(first.token))
        .send(resource.body);
      expect(created.status).toBe(201);
      const id = created.body.data.item._id;
      if (resource.path === 'social-accounts') {
        expect(created.body.data.item.visibility).toBe('private');
      } else {
        expect(created.body.data.item.isVisible).toBe(false);
      }

      const ownerRead = await request(app)
        .get(`/api/workspace/content/${resource.path}/${id}`)
        .set(auth(first.token));
      expect(ownerRead.status).toBe(200);
      expect((await request(app)
        .get(`/api/workspace/content/${resource.path}/${id}`)
        .set(auth(second.token))).status).toBe(404);
      expect((await request(app)
        .patch(`/api/workspace/content/${resource.path}/${id}`)
        .set(auth(first.token))
        .send(resource.update)).status).toBe(200);
      expect((await request(app)
        .patch(`/api/workspace/content/${resource.path}/${id}`)
        .set(auth(second.token))
        .send(resource.update)).status).toBe(404);
      expect((await request(app)
        .delete(`/api/workspace/content/${resource.path}/${id}`)
        .set(auth(second.token))).status).toBe(404);
      expect((await request(app)
        .delete(`/api/workspace/content/${resource.path}/${id}`)
        .set(auth(first.token))).status).toBe(200);
    }

    const settings = await request(app)
      .put('/api/workspace/settings')
      .set(auth(first.token))
      .send({ siteTitle: { en: 'First Workspace' } });
    expect(settings.status).toBe(200);
    const secondSettings = await request(app)
      .put('/api/workspace/settings')
      .set(auth(second.token))
      .send({ siteTitle: { en: 'Second Workspace' } });
    expect(secondSettings.status).toBe(200);
    expect((await request(app)
      .get('/api/workspace/settings')
      .set(auth(first.token))).body.data.settings.siteTitle.en).toBe('First Workspace');
    expect((await request(app)
      .get('/api/workspace/settings')
      .set(auth(second.token))).body.data.settings.siteTitle.en).toBe('Second Workspace');
    await request(app)
      .delete('/api/workspace/settings')
      .set(auth(first.token))
      .expect(200);
    expect((await request(app)
      .get('/api/workspace/settings')
      .set(auth(first.token))).body.data.settings.siteTitle.en).toBe('Portfolio');
    expect((await request(app)
      .get('/api/workspace/settings')
      .set(auth(second.token))).body.data.settings.siteTitle.en).toBe('Second Workspace');
  });

  test('publishes only visible, approved tenant content and never includes legacy records', async () => {
    const first = await createOwner('public-owner@example.com', 'Public Owner');
    const second = await createOwner('other-public-owner@example.com', 'Other Owner');
    const legacy = await Project.create({
      title: { en: 'Legacy Project' },
      slug: 'legacy-project',
      category: 'legacy',
      status: 'completed',
      isVisible: true,
      publicationStatus: 'published',
      publishedAt: new Date(),
    });

    const initialProfile = await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({
        fullName: 'Public Owner',
        email: 'private@example.com',
        phone: '+123456789',
        about: { en: 'Detailed biography' },
        summary: { en: 'Private summary' },
        careerObjective: { en: 'Private career objective' },
      });
    expect(initialProfile.status).toBe(200);
    expect(initialProfile.body.data.profile.isDiscoverable).toBe(false);
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Public Owner', isDiscoverable: true })
      .expect(200);
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(second.token))
      .send({ fullName: 'Other Owner', isDiscoverable: true })
      .expect(200);
    const account = await request(app)
      .post('/api/workspace/content/social-accounts')
      .set(auth(first.token))
      .send({
        platform: 'github',
        username: 'public-owner',
        profileUrl: 'https://github.com/public-owner',
      });
    expect(account.status).toBe(201);
    expect(account.body.data.item.visibility).toBe('private');

    const published = await createProject(first.token, 'Approved Project');
    const draft = await createProject(first.token, 'Draft Project');
    const hiddenPublished = await createProject(first.token, 'Hidden Published Project');
    await request(app)
      .patch(`/api/workspace/content/projects/${hiddenPublished.body.data.item._id}/publication`)
      .set(auth(first.token))
      .send({ publicationStatus: 'published' })
      .expect(200);
    await request(app)
      .post('/api/workspace/content/skills')
      .set(auth(first.token))
      .send({
        name: 'Private Skill',
        category: 'backend',
        level: 50,
        levelLabel: 'intermediate',
        status: 'learning',
      })
      .expect(201);
    await request(app)
      .patch(`/api/workspace/content/projects/${published.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ isVisible: true })
      .expect(200);
    await request(app)
      .patch(`/api/workspace/content/projects/${published.body.data.item._id}/publication`)
      .set(auth(first.token))
      .send({ publicationStatus: 'published' })
      .expect(200);
    await request(app)
      .patch('/api/workspace/publication')
      .set(auth(first.token))
      .send({ isPublished: true })
      .expect(200);

    const firstPublic = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(firstPublic.status).toBe(200);
    expect(firstPublic.body.data.projects.map((item) => item.title.en))
      .toEqual(['Approved Project']);
    expect(firstPublic.body.data.projects[0]._id).not.toBe(legacy.id);
    expect(firstPublic.body.data.projects.some((item) => item._id === draft.body.data.item._id))
      .toBe(false);
    expect(firstPublic.body.data.projects.some(
      (item) => item.title.en === 'Hidden Published Project',
    )).toBe(false);
    expect(firstPublic.body.data.skills).toHaveLength(0);
    expect(firstPublic.body.data.profile).not.toHaveProperty('email');
    expect(firstPublic.body.data.profile).not.toHaveProperty('phone');
    expect(firstPublic.body.data.profile).not.toHaveProperty('about');
    expect(firstPublic.body.data.profile).not.toHaveProperty('summary');
    expect(firstPublic.body.data.profile).not.toHaveProperty('careerObjective');
    expect(firstPublic.body.data.connectedAccounts).toHaveLength(0);
    expect((await request(app)
      .get(`/api/portfolios/${second.workspace.publicSlug}`)).status).toBe(404);
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Public Owner', aboutVisible: true })
      .expect(200);
    const aboutPortfolio = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(aboutPortfolio.body.data.profile.about.en).toBe('Detailed biography');
    expect(aboutPortfolio.body.data.profile.summary.en).toBe('Private summary');
    await request(app)
      .delete('/api/workspace/profile')
      .set(auth(second.token))
      .expect(200);
    expect((await request(app)
      .get('/api/workspace/profile')
      .set(auth(second.token))).status).toBe(404);
    expect((await request(app)
      .get('/api/workspace/profile')
      .set(auth(first.token))).status).toBe(200);

    await request(app)
      .patch(`/api/workspace/content/social-accounts/${account.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ visibility: 'public' })
      .expect(200);
    const visibleAccount = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(visibleAccount.body.data.connectedAccounts).toHaveLength(1);
    expect(visibleAccount.body.data.connectedAccounts[0].username).toBe('public-owner');
    expect(visibleAccount.body.data.connectedAccounts[0]).not.toHaveProperty('visibility');
    expect((await request(app)
      .get(`/api/workspace/content/social-accounts/${account.body.data.item._id}`)
      .set(auth(second.token))).status).toBe(404);
  });

  test('isolates private assets and resume versions until explicit publication', async () => {
    const first = await createOwner('asset-owner@example.com');
    const second = await createOwner('other-asset-owner@example.com');
    const uploadBuffer = Buffer.from('%PDF-1.4 workspace resume');
    const publicId = 'portfolio/workspaces/123e4567-e89b-12d3-a456-426614174000/resume';
    jest.spyOn(cloudinaryService, 'uploadWorkspaceBuffer').mockResolvedValue({
      publicId,
      resourceType: 'raw',
      format: 'pdf',
      bytes: uploadBuffer.length,
    });

    const deliveryConfig = jest.spyOn(
      cloudinaryService,
      'isWorkspacePrivateDeliveryConfigured',
    ).mockReturnValue(false);
    const unavailableUpload = await request(app)
      .post('/api/workspace/uploads')
      .set(auth(first.token))
      .attach('file', uploadBuffer, {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    expect(unavailableUpload.status).toBe(503);
    expect(unavailableUpload.body.error.code).toBe('PRIVATE_ASSET_DELIVERY_UNAVAILABLE');
    deliveryConfig.mockRestore();

    const uploaded = await request(app)
      .post('/api/workspace/uploads')
      .set(auth(first.token))
      .attach('file', uploadBuffer, {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });
    expect(uploaded.status).toBe(201);
    const uploadCall = cloudinaryService.uploadWorkspaceBuffer.mock.calls[0];
    expect(uploadCall.slice(0, 2)).toEqual([uploadBuffer, first.workspace.id]);
    expect(uploadCall[2]).toEqual(expect.any(String));
    expect(uploadCall[2]).not.toBe(first.workspace.id);

    const asset = uploaded.body.data.asset;
    expect((await request(app)
      .get(`/api/workspace/uploads/${asset.id}`)
      .set(auth(second.token))).status).toBe(404);
    expect((await request(app)
      .delete(`/api/workspace/uploads/${asset.id}`)
      .set(auth(second.token))).status).toBe(404);
    const foreignAssetReference = await request(app)
      .post('/api/workspace/resumes')
      .set(auth(second.token))
      .send({
        title: 'Cross-workspace file',
        versionLabel: 'v1',
        file: {
          url: asset.url,
          publicId: asset.publicId,
          resourceType: asset.resourceType,
          format: asset.format,
          bytes: asset.bytes,
        },
      });
    expect(foreignAssetReference.status).toBe(404);
    expect(foreignAssetReference.body.error.code).toBe('ASSET_NOT_FOUND');
    const ownerDownload = await request(app)
      .get(`/api/workspace/uploads/${asset.id}/download`)
      .set(auth(first.token));
    expect(ownerDownload.status).toBe(302);
    expect(ownerDownload.headers.location).toContain('__cld_token__');
    expect((await request(app)
      .get(`/api/workspace/uploads/${asset.id}/download`)
      .set(auth(second.token))).status).toBe(404);

    const resumeResponse = await request(app)
      .post('/api/workspace/resumes')
      .set(auth(first.token))
      .send({
        title: 'Private Resume',
        versionLabel: 'v1',
        targetRole: 'Confidential Role',
        notes: 'Private resume notes',
        file: {
          url: asset.url,
          publicId: asset.publicId,
          resourceType: asset.resourceType,
          format: asset.format,
          bytes: asset.bytes,
        },
      });
    expect(resumeResponse.status).toBe(201);
    expect(resumeResponse.body.data.item.isActive).toBe(false);
    expect(resumeResponse.body.data.item.isPublic).toBe(false);
      expect(resumeResponse.body.data.item).not.toHaveProperty('parsedText');
    const foreignResume = await request(app)
      .get(`/api/workspace/resumes/${resumeResponse.body.data.item._id}`)
      .set(auth(second.token));
    expect(foreignResume.status).toBe(404);

    const publicProfile = await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Asset Owner', isDiscoverable: true });
    if (publicProfile.body.data.profile.isDiscoverable !== true) {
      await request(app)
        .put('/api/workspace/profile')
        .set(auth(first.token))
        .send({ fullName: 'Asset Owner', isDiscoverable: true });
    }
    await request(app)
      .patch('/api/workspace/publication')
      .set(auth(first.token))
      .send({ isPublished: true })
      .expect(200);

    await request(app)
      .patch(`/api/workspace/resumes/${resumeResponse.body.data.item._id}/activate`)
      .set(auth(first.token))
      .expect(200);
    let publicPortfolio = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(publicPortfolio.body.data.resumes).toHaveLength(0);

    await request(app)
      .patch(`/api/workspace/resumes/${resumeResponse.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ isPublic: true })
      .expect(200);
    publicPortfolio = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(publicPortfolio.body.data.resumes).toHaveLength(1);
    expect(publicPortfolio.body.data.resumes[0].file.url).toContain('__cld_token__');
    expect(publicPortfolio.body.data.resumes[0].file).not.toHaveProperty('publicId');
    expect(publicPortfolio.body.data.resumes[0].file.url).not.toContain(first.workspace.id);
    expect(publicPortfolio.body.data.resumes[0]).not.toHaveProperty('parsedText');
    expect(publicPortfolio.body.data.resumes[0]).not.toHaveProperty('notes');
    expect(publicPortfolio.body.data.resumes[0]).not.toHaveProperty('targetRole');

    const inUse = await request(app)
      .delete(`/api/workspace/uploads/${asset.id}`)
      .set(auth(first.token));
    expect(inUse.status).toBe(409);
    expect(inUse.body.error.code).toBe('ASSET_IN_USE');
  });

  test('imports a manually linked GitHub repository as a hidden draft in the owner workspace', async () => {
    const first = await createOwner('github-owner@example.com');
    const second = await createOwner('other-github-owner@example.com');
    jest.spyOn(githubService, 'getPublicProfileForUsername').mockResolvedValue({
      username: 'octocat',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231',
      publicRepos: 1,
      followers: 1,
      profileUrl: 'https://github.com/octocat',
    });
    jest.spyOn(githubService, 'getPublicRepositoriesForUsername').mockResolvedValue([{
      name: 'hello-world',
      description: 'A public repository',
      language: 'JavaScript',
      stars: 2,
      forks: 1,
      url: 'https://github.com/octocat/hello-world',
      updatedAt: new Date().toISOString(),
      topics: [],
      isFork: false,
      defaultBranch: 'main',
    }]);

    await request(app)
      .put('/api/workspace/github/connection')
      .set(auth(first.token))
      .send({ username: 'octocat' })
      .expect(200);
    const imported = await request(app)
      .post('/api/workspace/github/repos/hello-world/import')
      .set(auth(first.token))
      .expect(201);
    expect(imported.body.data.item.isVisible).toBe(false);
    expect(imported.body.data.item.publicationStatus).toBe('draft');
    expect((await request(app)
      .get(`/api/workspace/content/projects/${imported.body.data.item._id}`)
      .set(auth(second.token))).status).toBe(404);
  });

  test('uses unique public slugs and prevents workspace IDs from being the public lookup contract', async () => {
    const first = await createOwner('slug-owner@example.com');
    const second = await createOwner('slug-owner-two@example.com');

    const updated = await request(app)
      .put('/api/workspace/slug')
      .set(auth(first.token))
      .send({ publicSlug: 'my-portfolio' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toEqual({
      publicSlug: 'my-portfolio',
      publicUrl: '/portfolio/my-portfolio',
    });

    const collision = await request(app)
      .put('/api/workspace/slug')
      .set(auth(second.token))
      .send({ publicSlug: 'my-portfolio' });
    expect(collision.status).toBe(409);
    expect(collision.body.error.code).toBe('SLUG_UNAVAILABLE');
    expect((await request(app)
      .get(`/api/portfolios/${first.workspace.id}`)).status).toBe(404);
  });

  test('validates richer content fields and filters private related content from public portfolios', async () => {
    const first = await createOwner('rich-content-owner@example.com');
    const second = await createOwner('rich-content-owner-two@example.com');
    const project = await createProject(first.token, 'Private Related Project');
    const foreignProject = await createProject(second.token, 'Foreign Related Project');
    const thumbnailProject = await createProject(first.token, 'Public Thumbnail Project');

    const skill = await request(app)
      .post('/api/workspace/content/skills')
      .set(auth(first.token))
      .send({
        name: 'Node.js',
        category: 'backend',
        level: 80,
        levelLabel: 'advanced',
        status: 'using',
        yearsExperience: 3.5,
        relatedProjectIds: [project.body.data.item._id],
      });
    expect(skill.status).toBe(201);
    expect(skill.body.data.item.yearsExperience).toBe(3.5);
    expect(skill.body.data.item.relatedProjectIds).toHaveLength(1);

    const foreignReference = await request(app)
      .post('/api/workspace/content/skills')
      .set(auth(first.token))
      .send({
        name: 'Foreign project reference',
        category: 'backend',
        level: 50,
        levelLabel: 'intermediate',
        status: 'learning',
        relatedProjectIds: [foreignProject.body.data.item._id],
      });
    expect(foreignReference.status).toBe(404);

    const experience = await request(app)
      .post('/api/workspace/content/experience')
      .set(auth(first.token))
      .send({
        type: 'work',
        organization: 'Example Company',
        role: { en: 'Engineer' },
        startDate: '2022-01-01',
        endDate: null,
        isCurrent: true,
        description: { en: 'Builds secure services.' },
        achievements: [{ en: 'Shipped a resilient service.' }],
      });
    expect(experience.status).toBe(201);
    expect(experience.body.data.item.description.en).toBe('Builds secure services.');
    expect(experience.body.data.item.achievements[0].en).toBe('Shipped a resilient service.');

    const achievement = await request(app)
      .post('/api/workspace/content/achievements')
      .set(auth(first.token))
      .send({
        title: { en: 'Engineering award' },
        type: 'award',
        date: '2024-01-01',
        verificationUrl: 'https://example.com/award',
        isFeatured: true,
      });
    expect(achievement.status).toBe(201);
    expect(achievement.body.data.item.verificationUrl).toBe('https://example.com/award');
    expect(achievement.body.data.item.isFeatured).toBe(true);

    const scope = { workspaceId: first.workspace._id, ownerUserId: first.workspace._id };
    const documentPublicId = `portfolio/workspaces/${first.workspace.id}/education.pdf`;
    await WorkspaceAsset.create({
      ...scope,
      publicId: documentPublicId,
      resourceType: 'raw',
      format: 'pdf',
      bytes: 100,
      originalName: 'education.pdf',
    });
    const imagePublicId = `portfolio/workspaces/${first.workspace.id}/thumbnail.png`;
    await WorkspaceAsset.create({
      ...scope,
      publicId: imagePublicId,
      resourceType: 'image',
      format: 'png',
      bytes: 100,
      originalName: 'thumbnail.png',
    });
    const thumbnailUpdate = await request(app)
      .patch(`/api/workspace/content/projects/${thumbnailProject.body.data.item._id}`)
      .set(auth(first.token))
      .send({
        thumbnail: {
          url: 'https://private.invalid/thumbnail',
          publicId: imagePublicId,
          resourceType: 'image',
          format: 'png',
          bytes: 100,
          alt: 'Portfolio preview',
        },
      });
    expect(thumbnailUpdate.status).toBe(200);
    await request(app)
      .patch(`/api/workspace/content/projects/${thumbnailProject.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ isVisible: true })
      .expect(200);
    await request(app)
      .patch(`/api/workspace/content/projects/${thumbnailProject.body.data.item._id}/publication`)
      .set(auth(first.token))
      .send({ publicationStatus: 'published' })
      .expect(200);

    const proofDocumentUpdate = await request(app)
      .patch(`/api/workspace/content/achievements/${achievement.body.data.item._id}`)
      .set(auth(first.token))
      .send({
        proofDocument: {
          url: 'https://private.invalid/award',
          publicId: documentPublicId,
          resourceType: 'raw',
          format: 'pdf',
          bytes: 100,
          alt: 'Award proof',
        },
      });
    expect(proofDocumentUpdate.status).toBe(200);

    const education = await request(app)
      .post('/api/workspace/content/education')
      .set(auth(first.token))
      .send({
        level: 'graduation',
        institution: 'Example University',
        startYear: 2020,
        supportingDocuments: [{
          url: 'https://private.invalid/education',
          publicId: documentPublicId,
          resourceType: 'raw',
          format: 'pdf',
          bytes: 100,
        }],
      });
    expect(education.status).toBe(201);

    await request(app)
      .patch(`/api/workspace/content/skills/${skill.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ isVisible: true })
      .expect(200);
    await request(app)
      .patch(`/api/workspace/content/education/${education.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ isVisible: true })
      .expect(200);
    await request(app)
      .patch(`/api/workspace/content/achievements/${achievement.body.data.item._id}/visibility`)
      .set(auth(first.token))
      .send({ isVisible: true })
      .expect(200);
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Rich Content Owner' })
      .expect(200);
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Rich Content Owner', isDiscoverable: true })
      .expect(200);
    await request(app)
      .patch('/api/workspace/publication')
      .set(auth(first.token))
      .send({ isPublished: true })
      .expect(200);
    let publicPortfolio = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(publicPortfolio.body.data.skills[0].relatedProjectIds).toEqual([]);
    expect(publicPortfolio.body.data.education[0].supportingDocuments).toEqual([]);
    expect(publicPortfolio.body.data.achievements[0].proofDocument).toBeNull();
    const publicThumbnail = publicPortfolio.body.data.projects.find(
      (item) => item.title.en === 'Public Thumbnail Project',
    );
    expect(publicThumbnail.thumbnail.url).toContain('__cld_token__');
    expect(publicThumbnail).not.toHaveProperty('thumbnail.publicId');

    await request(app)
      .patch(`/api/workspace/content/education/${education.body.data.item._id}`)
      .set(auth(first.token))
      .send({
        supportingDocuments: [{
          url: 'https://private.invalid/education',
          publicId: documentPublicId,
          resourceType: 'raw',
          format: 'pdf',
          bytes: 100,
          isPublic: true,
        }],
      })
      .expect(200);
    publicPortfolio = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(publicPortfolio.body.data.education[0].supportingDocuments).toHaveLength(1);
    expect(publicPortfolio.body.data.education[0].supportingDocuments[0].url)
      .toContain('__cld_token__');

    await request(app)
      .patch(`/api/workspace/content/achievements/${achievement.body.data.item._id}`)
      .set(auth(first.token))
      .send({
        proofDocument: {
          url: 'https://private.invalid/award',
          publicId: documentPublicId,
          resourceType: 'raw',
          format: 'pdf',
          bytes: 100,
          alt: 'Award proof',
          isPublic: true,
        },
      })
      .expect(200);
    publicPortfolio = await request(app)
      .get(`/api/portfolios/${first.workspace.publicSlug}`);
    expect(publicPortfolio.body.data.achievements[0].proofDocument.url)
      .toContain('__cld_token__');
    expect(publicPortfolio.body.data.achievements[0].proofDocument.publicId)
      .toBeUndefined();
  });

  test('isolates dashboard counts, activity, and uploads to the authenticated workspace', async () => {
    const first = await createOwner('dashboard-owner@example.com');
    const second = await createOwner('dashboard-owner-two@example.com');
    await createProject(first.token, 'Dashboard Project');

    const firstDashboard = await request(app)
      .get('/api/workspace/dashboard')
      .set(auth(first.token));
    const secondDashboard = await request(app)
      .get('/api/workspace/dashboard')
      .set(auth(second.token));
    const firstPreview = await request(app)
      .get('/api/workspace/portfolio/preview')
      .set(auth(first.token));
    const secondPreview = await request(app)
      .get('/api/workspace/portfolio/preview')
      .set(auth(second.token));
    expect(firstDashboard.status).toBe(200);
    expect(firstPreview.status).toBe(200);
    expect(firstPreview.body.data.projects).toHaveLength(1);
    expect(firstPreview.body.data.projects[0].publicationStatus).toBe('draft');
    expect(secondPreview.body.data.projects).toEqual([]);
    expect((await request(app).get('/api/workspace/portfolio/preview')).status).toBe(401);
    expect(firstDashboard.body.data.counts.projects).toBe(1);
    expect(firstDashboard.body.data.contentStatus.projectDrafts).toBe(1);
    expect(firstDashboard.body.data.recentProjects[0].title.en).toBe('Dashboard Project');
    expect(firstDashboard.body.data.recentActivity[0].title).toBe('Dashboard Project');
    expect(firstDashboard.body.data.workspace.publicUrl)
      .toContain(`/portfolio/${first.workspace.publicSlug}`);
    expect(secondDashboard.body.data.counts.projects).toBe(0);
    expect(secondDashboard.body.data.recentProjects).toEqual([]);
    expect(secondDashboard.body.data.recentActivity).toEqual([]);
  });

  test('accepts tenant contact submissions and keeps owner management scoped', async () => {
    const first = await createOwner('contact-owner@example.com');
    const second = await createOwner('contact-owner-two@example.com');
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Contact Owner', isDiscoverable: true })
      .expect(200);
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(first.token))
      .send({ fullName: 'Contact Owner', isDiscoverable: true })
      .expect(200);
    await request(app)
      .patch('/api/workspace/publication')
      .set(auth(first.token))
      .send({ isPublished: true })
      .expect(200);

    const submission = await request(app)
      .post(`/api/portfolios/${first.workspace.publicSlug}/contact`)
      .send({
        name: 'Portfolio Visitor',
        email: 'visitor@example.com',
        subject: 'Collaboration',
        message: 'I would like to discuss a project.',
      });
    expect(submission.status).toBe(201);
    const saved = await WorkspaceContactMessage.findOne({
      workspaceId: first.workspace._id,
    });
    expect(saved).not.toBeNull();

    const firstMessages = await request(app)
      .get('/api/workspace/contact-messages')
      .set(auth(first.token));
    expect(firstMessages.body.data.items).toHaveLength(1);
    expect(firstMessages.body.data.items[0]).not.toHaveProperty('workspaceId');
    expect(firstMessages.body.data.items[0]).not.toHaveProperty('ownerUserId');

    const secondMessages = await request(app)
      .get('/api/workspace/contact-messages')
      .set(auth(second.token));
    expect(secondMessages.body.data.items).toHaveLength(0);
    expect((await request(app)
      .get(`/api/workspace/contact-messages/${saved.id}`)
      .set(auth(second.token))).status).toBe(404);
    await request(app)
      .patch(`/api/workspace/contact-messages/${saved.id}/status`)
      .set(auth(first.token))
      .send({ status: 'read' })
      .expect(200);
  });

  test('requires matching image extension and replaces/removes only the owner profile photo', async () => {
    const owner = await createOwner('photo-owner@example.com');
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    let uploadNumber = 0;
    jest.spyOn(cloudinaryService, 'uploadWorkspaceBuffer').mockImplementation(async (
      _buffer,
      _workspaceId,
      assetStorageKey,
    ) => {
      uploadNumber += 1;
      return {
        publicId: `portfolio/workspaces/${assetStorageKey}/photo-${uploadNumber}`,
        resourceType: 'image',
        format: 'png',
        bytes: png.length,
      };
    });
    jest.spyOn(cloudinaryService, 'destroyWorkspaceAsset').mockResolvedValue({ result: 'ok' });

    const mismatchedExtension = await request(app)
      .post('/api/workspace/uploads')
      .set(auth(owner.token))
      .attach('file', png, { filename: 'portrait.txt', contentType: 'image/png' });
    expect(mismatchedExtension.status).toBe(415);
    const invalidSignature = await request(app)
      .post('/api/workspace/uploads')
      .set(auth(owner.token))
      .attach('file', Buffer.from('not a PNG'), {
        filename: 'portrait.png',
        contentType: 'image/png',
      });
    expect(invalidSignature.status).toBe(415);

    const firstUpload = await request(app)
      .post('/api/workspace/uploads')
      .set(auth(owner.token))
      .attach('file', png, { filename: 'portrait.png', contentType: 'image/png' });
    const firstAsset = firstUpload.body.data.asset;
    const toPhoto = (asset) => ({
      url: asset.url,
      publicId: asset.publicId,
      resourceType: asset.resourceType,
      format: asset.format,
      bytes: asset.bytes,
      alt: 'Profile portrait',
    });
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(owner.token))
      .send({ fullName: 'Photo Owner', photo: toPhoto(firstAsset) })
      .expect(200);

    const secondUpload = await request(app)
      .post('/api/workspace/uploads')
      .set(auth(owner.token))
      .attach('file', png, { filename: 'replacement.png', contentType: 'image/png' });
    const secondAsset = secondUpload.body.data.asset;
    await request(app)
      .put('/api/workspace/profile')
      .set(auth(owner.token))
      .send({ fullName: 'Photo Owner', photo: toPhoto(secondAsset) })
      .expect(200);
    expect(await WorkspaceAsset.exists({ publicId: firstAsset.publicId })).toBeFalsy();

    const removed = await request(app)
      .delete('/api/workspace/profile/photo')
      .set(auth(owner.token));
    expect(removed.status).toBe(200);
    expect(removed.body.data.profile.photo).toBeNull();
    expect(await WorkspaceAsset.exists({ publicId: secondAsset.publicId })).toBeFalsy();
  });
});

describe('workspace model indexes', () => {
  test('keeps new uniqueness constraints tenant-scoped without changing legacy project uniqueness', () => {
    const legacyProjectIndexes = Project.schema.indexes();
    expect(legacyProjectIndexes.some(([keys, options]) => (
      keys.slug === 1 && options.unique === true
    ))).toBe(true);

    expect(WorkspaceProfile.schema.path('singletonKey')).toBeUndefined();
    expect(WorkspaceSettings.schema.path('singletonKey')).toBeUndefined();
    expect(WorkspaceProject.schema.indexes().some(([keys, options]) => (
      keys.workspaceId === 1 && keys.slug === 1 && options.unique === true
    ))).toBe(true);
    expect(WorkspaceResume.schema.indexes().some(([keys, options]) => (
      keys.workspaceId === 1
      && keys.isActive === 1
      && options.unique === true
      && options.partialFilterExpression.isActive === true
    ))).toBe(true);
    expect(WorkspaceResume.schema.indexes().some(([keys, options]) => (
      keys.isActive === 1
      && !keys.workspaceId
      && options.unique === true
    ))).toBe(false);
    expect(WorkspaceAsset.schema.indexes().some(([keys, options]) => (
      keys.workspaceId === 1
      && keys.ownerUserId === 1
      && keys.publicId === 1
      && options.unique === true
    ))).toBe(true);
  });
});
