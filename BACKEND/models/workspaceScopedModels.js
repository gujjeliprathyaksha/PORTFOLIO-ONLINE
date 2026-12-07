const mongoose = require('mongoose');
const Profile = require('./Profile');
const Settings = require('./Settings');
const Project = require('./Project');
const Skill = require('./Skill');
const Education = require('./Education');
const Experience = require('./Experience');
const Certificate = require('./Certificate');
const Achievement = require('./Achievement');
const Resume = require('./Resume');
const ConnectedAccount = require('./ConnectedAccount');

const objectId = mongoose.Schema.Types.ObjectId;
const supportingDocumentSchema = Project.schema.path('screenshots').schema.clone();
supportingDocumentSchema.add({
  isPublic: { type: Boolean, default: false },
});
const achievementProofSchema = Resume.schema.path('file').schema.clone();
achievementProofSchema.add({
  isPublic: { type: Boolean, default: false },
});

function createScopedModel(baseModel, modelName, collectionName, options = {}) {
  const schema = baseModel.schema.clone();
  schema.clearIndexes();

  for (const field of options.removeFields || []) {
    schema.remove(field);
  }
  for (const [field, definition] of Object.entries(options.replaceFields || {})) {
    schema.remove(field);
    schema.add({ [field]: definition });
  }
  if (options.addFields) schema.add(options.addFields);

  schema.add({
    workspaceId: {
      type: objectId,
      ref: 'Workspace',
      required: true,
      immutable: true,
    },
    ownerUserId: {
      type: objectId,
      ref: 'Admin',
      required: true,
      immutable: true,
    },
  });
  schema.index({ workspaceId: 1, ownerUserId: 1 }, options.scopeIndexOptions || {});
  for (const [fields, indexOptions] of options.indexes || []) {
    schema.index(fields, indexOptions);
  }

  return mongoose.models[modelName]
    || mongoose.model(modelName, schema, collectionName);
}

const WorkspaceProfile = createScopedModel(
  Profile,
  'WorkspaceProfile',
  'workspaceprofiles',
  {
    removeFields: ['singletonKey'],
    addFields: {
      about: {
        en: { type: String, maxlength: 5000 },
        te: { type: String, maxlength: 5000 },
        hi: { type: String, maxlength: 5000 },
      },
      professionalInterests: { type: [String], default: [] },
      careerGoals: { type: [String], default: [] },
      keyStrengths: { type: [String], default: [] },
      showEmail: { type: Boolean, default: false },
      aboutVisible: { type: Boolean, default: false },
    },
    scopeIndexOptions: { unique: true },
  },
);
const WorkspaceSettings = createScopedModel(
  Settings,
  'WorkspaceSettings',
  'workspacesettings',
  {
    removeFields: ['singletonKey'],
    addFields: {
      navigation: {
        type: [{
          key: { type: String, required: true },
          label: { type: String, required: true },
          order: { type: Number, min: 0, required: true },
          isVisible: { type: Boolean, default: true },
        }],
        default: [],
      },
    },
    scopeIndexOptions: { unique: true },
  },
);
const WorkspaceProject = createScopedModel(
  Project,
  'WorkspaceProject',
  'workspaceprojects',
  {
    replaceFields: {
      slug: {
        type: String,
        required: true,
        immutable: true,
        lowercase: true,
        trim: true,
      },
    },
    addFields: {
      thumbnail: {
        type: Project.schema.path('screenshots').schema,
        default: null,
      },
    },
    indexes: [
      [{ workspaceId: 1, slug: 1 }, { unique: true }],
      [{ workspaceId: 1, isVisible: 1, publicationStatus: 1, order: 1 }],
    ],
  },
);
const WorkspaceSkill = createScopedModel(Skill, 'WorkspaceSkill', 'workspaceskills', {
  addFields: {
    yearsExperience: { type: Number, min: 0, max: 100, default: null },
    relatedProjectIds: [{ type: objectId, ref: 'WorkspaceProject' }],
  },
});
const WorkspaceEducation = createScopedModel(
  Education,
  'WorkspaceEducation',
  'workspaceeducation',
  {
    addFields: {
      supportingDocuments: {
        type: [supportingDocumentSchema],
        default: [],
      },
    },
  },
);
const WorkspaceExperience = createScopedModel(
  Experience,
  'WorkspaceExperience',
  'workspaceexperiences',
  {
    addFields: {
      description: {
        en: { type: String, maxlength: 5000 },
        te: { type: String, maxlength: 5000 },
        hi: { type: String, maxlength: 5000 },
      },
      achievements: [{
        en: { type: String, maxlength: 5000 },
        te: { type: String, maxlength: 5000 },
        hi: { type: String, maxlength: 5000 },
      }],
    },
  },
);
const WorkspaceCertificate = createScopedModel(
  Certificate,
  'WorkspaceCertificate',
  'workspacecertificates',
);
const WorkspaceAchievement = createScopedModel(
  Achievement,
  'WorkspaceAchievement',
  'workspaceachievements',
  {
    addFields: {
      verificationUrl: { type: String, default: '' },
      isFeatured: { type: Boolean, default: false },
      proofDocument: {
        type: achievementProofSchema,
        default: null,
      },
    },
  },
);
const WorkspaceResume = createScopedModel(
  Resume,
  'WorkspaceResume',
  'workspaceresumes',
  {
    replaceFields: {
      isPublic: { type: Boolean, default: false },
    },
    indexes: [
      [{
        workspaceId: 1,
        isActive: 1,
      }, {
        unique: true,
        partialFilterExpression: { isActive: true },
      }],
    ],
  },
);
const WorkspaceConnectedAccount = createScopedModel(
  ConnectedAccount,
  'WorkspaceConnectedAccount',
  'workspaceconnectedaccounts',
);

const workspaceAssetSchema = new mongoose.Schema({
  workspaceId: {
    type: objectId,
    ref: 'Workspace',
    required: true,
    immutable: true,
  },
  ownerUserId: {
    type: objectId,
    ref: 'Admin',
    required: true,
    immutable: true,
  },
  publicId: { type: String, required: true, immutable: true },
  resourceType: { type: String, enum: ['image', 'raw'], required: true },
  format: { type: String, required: true },
  bytes: { type: Number, min: 0, required: true },
  originalName: { type: String, required: true },
}, { timestamps: true });
workspaceAssetSchema.index(
  { workspaceId: 1, ownerUserId: 1, publicId: 1 },
  { unique: true },
);
const WorkspaceAsset = mongoose.models.WorkspaceAsset
  || mongoose.model('WorkspaceAsset', workspaceAssetSchema, 'workspaceassets');

const workspaceGithubConnectionSchema = new mongoose.Schema({
  _id: {
    type: objectId,
    ref: 'Workspace',
    required: true,
  },
  workspaceId: {
    type: objectId,
    ref: 'Workspace',
    required: true,
    immutable: true,
  },
  ownerUserId: {
    type: objectId,
    ref: 'Admin',
    required: true,
    immutable: true,
  },
  username: { type: String, trim: true, required: true },
  lastSyncedAt: { type: Date, default: null },
}, { timestamps: true });
const WorkspaceGithubConnection = mongoose.models.WorkspaceGithubConnection
  || mongoose.model(
    'WorkspaceGithubConnection',
    workspaceGithubConnectionSchema,
    'workspacegithubconnections',
  );

const workspaceContactReplySchema = new mongoose.Schema({
  body: { type: String, required: true, maxlength: 5000 },
  sentBy: { type: objectId, ref: 'Admin', required: true },
  sentAt: { type: Date, default: Date.now, required: true },
}, { _id: false });
const workspaceContactMessageSchema = new mongoose.Schema({
  workspaceId: {
    type: objectId,
    ref: 'Workspace',
    required: true,
    immutable: true,
  },
  ownerUserId: {
    type: objectId,
    ref: 'Admin',
    required: true,
    immutable: true,
  },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, maxlength: 2000 },
  company: { type: String, default: '', maxlength: 200 },
  status: {
    type: String,
    enum: ['new', 'read', 'replied', 'archived'],
    default: 'new',
    required: true,
  },
  replies: { type: [workspaceContactReplySchema], default: [] },
}, { timestamps: true });
workspaceContactMessageSchema.index({ workspaceId: 1, ownerUserId: 1, createdAt: -1 });
const WorkspaceContactMessage = mongoose.models.WorkspaceContactMessage
  || mongoose.model(
    'WorkspaceContactMessage',
    workspaceContactMessageSchema,
    'workspacecontactmessages',
  );

module.exports = {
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
};
