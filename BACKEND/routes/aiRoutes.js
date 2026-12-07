const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const authorize = require('../middleware/authorize');
const aiRateLimiter = require('../middleware/aiRateLimiter');
const validate = require('../middleware/validate');
const AIKnowledge = require('../models/AIKnowledge');
const aiKnowledgeService = require('../services/aiKnowledgeService');
const { schemas } = require('../validators/aiValidators');
const aiController = require('../controllers/aiController');
const aiUsageController = require('../controllers/aiUsageController');
const aiOperations = require('../services/ai/operations');
const { aiWorkspaceQuota } = require('../middleware/aiWorkspaceQuota');
const Joi = require('joi');

const publicRouter = express.Router();
publicRouter.post(
  '/chat',
  aiRateLimiter,
  validate(schemas.chat),
  asyncHandler(aiController.chat),
);
publicRouter.post(
  '/explain-project',
  aiRateLimiter,
  validate(schemas.explainProject),
  asyncHandler(aiController.explainProject),
);
publicRouter.post(
  '/career-guidance',
  aiRateLimiter,
  validate(schemas.careerGuidance),
  asyncHandler(aiController.careerGuidance),
);

const knowledge = crudFactory({
  model: AIKnowledge,
  resourceName: 'ai_knowledge',
  searchableFields: ['title', 'content'],
  allowedFilters: ['isVisible'],
  beforeSave: aiKnowledgeService.beforeSave,
});

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/usage',
  authorize('superadmin'),
  asyncHandler(aiUsageController.getUsage),
);
adminRouter.post(
  '/operation',
  aiWorkspaceQuota,
  validate({
    body: Joi.object({
      operation: Joi.string().valid(
        'about',
        'project_description',
        'readme',
        'resume_review',
        'resume_generator',
        'portfolio_improvements',
        'learning_recommendations',
        'digital_identity_review',
        'linkedin_headline',
        'personal_branding_strategy',
        'skill_highlights',
        'career_roadmap',
        'skill_gap',
        'interview_prep',
        'mock_interview',
        'cover_letter',
        'job_description',
        'application_assistance',
        'linkedin_post',
      ).required(),
      input: Joi.object().required(),
    }).required(),
  }),
  asyncHandler(async (req, res) => {
    const result = await aiOperations.generateOperation(req.body.operation, req.body.input);
    const { sendSuccess } = require('../utils/response');
    return sendSuccess(res, result);
  }),
);
adminRouter.post(
  '/draft',
  validate(schemas.adminDraft),
  asyncHandler(aiController.draftContent),
);
adminRouter.get(
  '/knowledge',
  validate(schemas.knowledgeList),
  asyncHandler(knowledge.list),
);
adminRouter.post(
  '/knowledge',
  validate(schemas.knowledgeCreate),
  asyncHandler(knowledge.create),
);
adminRouter.patch(
  '/knowledge/reorder',
  validate(schemas.knowledgeReorder),
  asyncHandler(knowledge.reorder),
);
adminRouter.patch(
  '/knowledge/:id/visibility',
  validate(schemas.knowledgeVisibility),
  asyncHandler(knowledge.toggleVisibility),
);
adminRouter.get(
  '/knowledge/:id',
  validate(schemas.knowledgeId),
  asyncHandler(knowledge.get),
);
adminRouter.patch(
  '/knowledge/:id',
  validate(schemas.knowledgeUpdate),
  asyncHandler(knowledge.update),
);
adminRouter.delete(
  '/knowledge/:id',
  validate(schemas.knowledgeId),
  asyncHandler(knowledge.remove),
);

module.exports = { adminRouter, publicRouter };
