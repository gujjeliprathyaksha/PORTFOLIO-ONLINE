const express = require('express');
const Joi = require('joi');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const {
  configureConnection,
  getConnectionStatus,
  getProfile,
  getReadmePreview,
  getRepositories,
  importRepository,
  refreshRepositories,
  setSelectedRepositories,
} = require('../controllers/githubController');

const publicRouter = express.Router();
publicRouter.get(
  '/repos',
  validate({ query: Joi.object({
    includeForks: Joi.boolean().default(false),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(100),
  }) }),
  asyncHandler(getRepositories),
);
publicRouter.get('/profile', asyncHandler(getProfile));
publicRouter.get(
  '/repos/:owner/:repo/readme-preview',
  validate({ params: Joi.object({
    owner: Joi.string().pattern(/^[A-Za-z0-9-]{1,39}$/).required(),
    repo: Joi.string().pattern(/^[A-Za-z0-9._-]{1,100}$/).required(),
  }) }),
  asyncHandler(getReadmePreview),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/connection', asyncHandler(getConnectionStatus));
adminRouter.put(
  '/connection',
  validate({ body: Joi.object({
    username: Joi.string().trim().lowercase().pattern(/^[A-Za-z0-9-]{1,39}$/).required(),
  }) }),
  asyncHandler(configureConnection),
);
adminRouter.get(
  '/repos',
  validate({ query: Joi.object({
    includeForks: Joi.boolean().default(true),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(100),
  }) }),
  asyncHandler(getRepositories),
);
adminRouter.put(
  '/repos/selection',
  validate({ body: Joi.object({
    repositories: Joi.array().items(
      Joi.string().pattern(/^[A-Za-z0-9._-]{1,100}$/),
    ).max(100).required(),
  }) }),
  asyncHandler(setSelectedRepositories),
);
adminRouter.post('/refresh', asyncHandler(refreshRepositories));
adminRouter.post(
  '/repos/:name/import',
  validate({ params: Joi.object({
    name: Joi.string().pattern(/^[A-Za-z0-9._-]{1,100}$/).required(),
  }) }),
  asyncHandler(importRepository),
);

module.exports = { adminRouter, publicRouter };
