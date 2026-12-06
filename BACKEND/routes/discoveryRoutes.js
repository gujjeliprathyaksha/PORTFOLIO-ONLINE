const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const {
  discoverySearchLimiter,
  reportLimiter,
} = require('../middleware/discoveryRateLimiter');
const {
  listReports,
  search,
  submitReport,
  updateReport,
} = require('../controllers/discoveryController');

const objectId = Joi.string().hex().length(24);
const publicRouter = express.Router();
publicRouter.get(
  '/search',
  discoverySearchLimiter,
  validate({ query: Joi.object({
    q: Joi.string().trim().max(100).allow(''),
    skill: Joi.string().trim().max(100).allow(''),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10),
  }) }),
  asyncHandler(search),
);
publicRouter.post(
  '/reports',
  reportLimiter,
  validate({ body: Joi.object({
    targetType: Joi.string().valid(
      'profile',
      'project',
      'blog',
      'service',
      'custom-section',
    ).required(),
    targetSlug: Joi.string().trim().lowercase().pattern(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).max(200).allow(''),
    targetId: objectId.allow(null),
    reason: Joi.string().valid('spam', 'harassment', 'misleading', 'copyright', 'privacy', 'other').required(),
    details: Joi.string().trim().max(2000).allow(''),
  }) }),
  asyncHandler(submitReport),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate({ query: Joi.object({
    status: Joi.string().valid('open', 'reviewed', 'dismissed', 'actioned'),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }) }),
  asyncHandler(listReports),
);
adminRouter.patch(
  '/:id',
  validate({
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: Joi.string().valid('open', 'reviewed', 'dismissed', 'actioned').required(),
    }),
  }),
  asyncHandler(updateReport),
);

module.exports = { adminRouter, publicRouter };
