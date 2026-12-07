const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');
const { schemas, workspaceSchemas } = require('../validators/contentValidators');
const accountValidators = require('../validators/connectedAccountValidators');
const achievementService = require('../services/achievementService');
const certificateService = require('../services/certificateService');
const { beforeSave: connectedAccountBeforeSave } = require('./connectedAccountController');
const educationService = require('../services/educationService');
const experienceService = require('../services/experienceService');
const projectService = require('../services/projectService');
const workspaceAssetService = require('../services/workspaceAssetService');
const {
  WorkspaceAchievement,
  WorkspaceCertificate,
  WorkspaceConnectedAccount,
  WorkspaceEducation,
  WorkspaceExperience,
  WorkspaceProject,
  WorkspaceSkill,
} = require('../models/workspaceScopedModels');
const Joi = require('joi');

function forbidFields(schema, fields) {
  return schema.fork(fields, (field) => field.forbidden());
}

function requestSchema(body, params) {
  const result = { body };
  if (params) result.params = params;
  return result;
}

const projectPublicationBody = Joi.object({
  publicationStatus: Joi.string().valid('draft', 'published').required(),
}).required();
const projectVisibilityBody = Joi.object({
  isVisible: Joi.boolean().required(),
}).required();
const accountVisibilityBody = accountValidators.visibility;

const resourceConfigs = {
  projects: {
    model: WorkspaceProject,
    searchableFields: ['title.en', 'techStack', 'category'],
    filterFields: ['category', 'status', 'isVisible', 'isFeatured', 'publicationStatus'],
    listSchema: {
      query: Joi.object({
        q: Joi.string().trim().max(100).allow(''),
        category: Joi.string().trim().max(100),
        status: Joi.string().valid('completed', 'in-progress'),
        isVisible: Joi.boolean(),
        isFeatured: Joi.boolean(),
        publicationStatus: Joi.string().valid('draft', 'published'),
      }),
    },
    createSchema: requestSchema(forbidFields(
      schemas.workspaceProjectCreate.body,
      ['isVisible', 'publicationStatus', 'publishedAt'],
    )),
    updateSchema: requestSchema(
      forbidFields(schemas.workspaceProjectUpdate.body, [
        'isVisible',
        'publicationStatus',
        'publishedAt',
      ]),
      schemas.workspaceProjectUpdate.params,
    ),
    idSchema: schemas.projectId,
    visibilitySchema: requestSchema(
      projectVisibilityBody,
      schemas.projectVisibility.params,
    ),
    beforeSave: (data, context) => projectService.beforeSave(data, {
      ...context,
      model: WorkspaceProject,
      scope: context.scope,
    }),
    createDefaults: { isVisible: false, publicationStatus: 'draft', publishedAt: null },
    visibilityField: 'isVisible',
    publicationSchema: requestSchema(
      projectPublicationBody,
      schemas.projectPublication.params,
    ),
    sort: { order: 1, createdAt: -1, _id: 1 },
  },
  skills: {
    model: WorkspaceSkill,
    searchableFields: ['name', 'category', 'icon'],
    filterFields: ['category', 'status', 'levelLabel', 'isVisible'],
    listSchema: schemas.skillList,
    createSchema: requestSchema(forbidFields(workspaceSchemas.skillCreate.body, ['isVisible'])),
    updateSchema: requestSchema(
      forbidFields(workspaceSchemas.skillUpdate.body, ['isVisible']),
      workspaceSchemas.skillUpdate.params,
    ),
    idSchema: schemas.skillId,
    visibilitySchema: requestSchema(
      schemas.skillVisibility.body,
      schemas.skillVisibility.params,
    ),
    async beforeSave(data, context) {
      if (data.relatedProjectIds) {
        const ids = [...new Set(data.relatedProjectIds.map(String))];
        const count = await WorkspaceProject.countDocuments({
          ...context.scope,
          _id: { $in: ids },
        });
        if (count !== ids.length) {
          throw new ApiError(404, 'NOT_FOUND', 'One or more related projects were not found');
        }
      }
      return {
        ...data,
        ...(data.name !== undefined ? { name: sanitizeText(data.name, 100) } : {}),
      };
    },
    createDefaults: { isVisible: false },
    visibilityField: 'isVisible',
    sort: { order: 1, _id: 1 },
  },
  education: {
    model: WorkspaceEducation,
    searchableFields: ['institution', 'department'],
    filterFields: ['level', 'isVisible'],
    listSchema: schemas.educationAdminList,
    createSchema: requestSchema(forbidFields(workspaceSchemas.educationCreate.body, ['isVisible'])),
    updateSchema: requestSchema(
      forbidFields(workspaceSchemas.educationUpdate.body, ['isVisible']),
      workspaceSchemas.educationUpdate.params,
    ),
    idSchema: schemas.educationId,
    visibilitySchema: requestSchema(
      schemas.educationVisibility.body,
      schemas.educationVisibility.params,
    ),
    beforeSave: educationService.beforeSave,
    createDefaults: { isVisible: false },
    visibilityField: 'isVisible',
    sort: { order: 1, startYear: -1, _id: 1 },
  },
  experience: {
    model: WorkspaceExperience,
    searchableFields: ['organization', 'role.en', 'location'],
    filterFields: ['type', 'isVisible'],
    listSchema: schemas.experienceAdminList,
    createSchema: requestSchema(forbidFields(workspaceSchemas.experienceCreate.body, ['isVisible'])),
    updateSchema: requestSchema(
      forbidFields(workspaceSchemas.experienceUpdate.body, ['isVisible']),
      workspaceSchemas.experienceUpdate.params,
    ),
    idSchema: schemas.experienceId,
    visibilitySchema: requestSchema(
      schemas.experienceVisibility.body,
      schemas.experienceVisibility.params,
    ),
    beforeSave(data) {
      const sanitized = experienceService.beforeSave(data);
      if (sanitized.description) {
        sanitized.description = sanitizeLocalizedText(sanitized.description, 5000);
      }
      if (sanitized.achievements) {
        sanitized.achievements = sanitized.achievements.map((item) => (
          sanitizeLocalizedText(item, 5000)
        ));
      }
      return sanitized;
    },
    createDefaults: { isVisible: false },
    visibilityField: 'isVisible',
    sort: { order: 1, startDate: -1, _id: 1 },
  },
  certificates: {
    model: WorkspaceCertificate,
    searchableFields: ['title.en', 'issuer', 'credentialId'],
    filterFields: ['category', 'isVisible'],
    listSchema: schemas.certificateList,
    createSchema: requestSchema(forbidFields(schemas.certificateCreate.body, ['isVisible'])),
    updateSchema: requestSchema(
      forbidFields(schemas.certificateUpdate.body, ['isVisible']),
      schemas.certificateUpdate.params,
    ),
    idSchema: schemas.certificateId,
    visibilitySchema: requestSchema(
      schemas.certificateVisibility.body,
      schemas.certificateVisibility.params,
    ),
    beforeSave: certificateService.beforeSave,
    createDefaults: { isVisible: false },
    visibilityField: 'isVisible',
    sort: { order: 1, issueDate: -1, _id: 1 },
  },
  achievements: {
    model: WorkspaceAchievement,
    searchableFields: ['title.en', 'organization', 'description.en'],
    filterFields: ['type', 'isVisible'],
    listSchema: schemas.achievementAdminList,
    createSchema: requestSchema(forbidFields(workspaceSchemas.achievementCreate.body, ['isVisible'])),
    updateSchema: requestSchema(
      forbidFields(workspaceSchemas.achievementUpdate.body, ['isVisible']),
      workspaceSchemas.achievementUpdate.params,
    ),
    idSchema: schemas.achievementId,
    visibilitySchema: requestSchema(
      schemas.achievementVisibility.body,
      schemas.achievementVisibility.params,
    ),
    beforeSave(data) {
      const sanitized = achievementService.beforeSave(data);
      if (sanitized.proofDocument?.alt !== undefined) {
        sanitized.proofDocument = {
          ...sanitized.proofDocument,
          alt: sanitizeText(sanitized.proofDocument.alt, 300),
        };
      }
      return sanitized;
    },
    createDefaults: { isVisible: false },
    visibilityField: 'isVisible',
    sort: { order: 1, date: -1, _id: 1 },
  },
  'social-accounts': {
    model: WorkspaceConnectedAccount,
    searchableFields: ['platformName', 'username', 'platform'],
    filterFields: ['platform', 'visibility'],
    listSchema: { query: accountValidators.adminList },
    createSchema: requestSchema(forbidFields(accountValidators.create, ['visibility'])),
    updateSchema: requestSchema(
      forbidFields(accountValidators.update, ['visibility']),
      accountValidators.id,
    ),
    idSchema: { params: accountValidators.id },
    visibilitySchema: requestSchema(accountVisibilityBody, accountValidators.id),
    beforeSave: connectedAccountBeforeSave,
    createDefaults: { visibility: 'private' },
    visibilityField: 'visibility',
    sort: { order: 1, createdAt: -1, _id: 1 },
  },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scopeFor(req) {
  return workspaceAssetService.getScope(req);
}

function queryFor(req, config) {
  const query = { ...scopeFor(req) };
  for (const field of config.filterFields) {
    if (req.query[field] !== undefined) query[field] = req.query[field];
  }
  const search = req.query.q;
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i');
    query.$or = config.searchableFields.map((field) => ({ [field]: expression }));
  }
  return query;
}

function createController(config) {
  return {
    async list(req, res) {
      const filter = queryFor(req, config);
      const [documents, total] = await Promise.all([
        config.model.find(filter).sort(config.sort),
        config.model.countDocuments(filter),
      ]);
      const items = await Promise.all(
        documents.map((document) => workspaceAssetService.serializeDocument(document, req)),
      );
      return sendSuccess(res, { items, total });
    },

    async get(req, res) {
      const document = await config.model.findOne({
        _id: req.params.id,
        ...scopeFor(req),
      });
      if (!document) throw new ApiError(404, 'NOT_FOUND', 'Content not found');
      return sendSuccess(res, {
        item: await workspaceAssetService.serializeDocument(document, req),
      });
    },

    async create(req, res) {
      const scope = scopeFor(req);
      let data = config.beforeSave
        ? await config.beforeSave(req.body, { operation: 'create', scope, req })
        : { ...req.body };
      data = await workspaceAssetService.validateAssetReferences(data, req);
      data = { ...data, ...config.createDefaults };
      const document = await config.model.create({ ...data, ...scope });
      return sendSuccess(res, {
        item: await workspaceAssetService.serializeDocument(document, req),
      }, 201);
    },

    async update(req, res) {
      const scope = scopeFor(req);
      const document = await config.model.findOne({
        _id: req.params.id,
        ...scope,
      });
      if (!document) throw new ApiError(404, 'NOT_FOUND', 'Content not found');

      let data = config.beforeSave
        ? await config.beforeSave(req.body, {
          operation: 'update',
          document,
          scope,
          req,
        })
        : { ...req.body };
      data = await workspaceAssetService.validateAssetReferences(data, req);
      document.set(data);
      await document.save();
      return sendSuccess(res, {
        item: await workspaceAssetService.serializeDocument(document, req),
      });
    },

    async remove(req, res) {
      const document = await config.model.findOneAndDelete({
        _id: req.params.id,
        ...scopeFor(req),
      });
      if (!document) throw new ApiError(404, 'NOT_FOUND', 'Content not found');
      return sendSuccess(res, { id: document.id, deleted: true });
    },

    async setVisibility(req, res) {
      const document = await config.model.findOne({
        _id: req.params.id,
        ...scopeFor(req),
      });
      if (!document) throw new ApiError(404, 'NOT_FOUND', 'Content not found');
      document.set(config.visibilityField, req.body[config.visibilityField]);
      await document.save();
      return sendSuccess(res, {
        item: await workspaceAssetService.serializeDocument(document, req),
      });
    },

    async setPublication(req, res) {
      const document = await config.model.findOne({
        _id: req.params.id,
        ...scopeFor(req),
      });
      if (!document) throw new ApiError(404, 'NOT_FOUND', 'Project not found');
      document.publicationStatus = req.body.publicationStatus;
      document.publishedAt = req.body.publicationStatus === 'published' ? new Date() : null;
      await document.save();
      return sendSuccess(res, {
        item: await workspaceAssetService.serializeDocument(document, req),
      });
    },

    async reorder(req, res) {
      const scope = scopeFor(req);
      const ids = req.body.items.map((item) => item.id);
      if (new Set(ids).size !== ids.length) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Each content item may appear only once');
      }

      const ownedCount = await config.model.countDocuments({
        ...scope,
        _id: { $in: ids },
      });
      if (ownedCount !== ids.length) {
        throw new ApiError(404, 'NOT_FOUND', 'One or more content items were not found');
      }

      await config.model.bulkWrite(req.body.items.map(({ id, order }) => ({
        updateOne: {
          filter: { _id: id, ...scope },
          update: { $set: { order } },
        },
      })));
      return sendSuccess(res, { updated: ids.length });
    },
  };
}

function getResource(name) {
  const config = resourceConfigs[name];
  if (!config) throw new ApiError(404, 'NOT_FOUND', 'Workspace content resource not found');
  return { ...config, ...createController(config) };
}

module.exports = { getResource, resourceConfigs };
