const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const workspaceGithubController = require('../controllers/workspaceGithubController');

const router = express.Router();
router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get('/connection', asyncHandler(workspaceGithubController.getConnection));
router.put(
  '/connection',
  validate({
    body: Joi.object({
      username: Joi.string().trim().lowercase().pattern(/^[A-Za-z0-9-]{1,39}$/).required(),
    }).required(),
  }),
  asyncHandler(workspaceGithubController.connect),
);
router.delete('/connection', asyncHandler(workspaceGithubController.disconnect));
router.get(
  '/repos',
  validate({
    query: Joi.object({
      includeForks: Joi.boolean().default(false),
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(50),
    }),
  }),
  asyncHandler(workspaceGithubController.listRepositories),
);
router.post(
  '/repos/:name/import',
  validate({
    params: Joi.object({
      name: Joi.string().pattern(/^[A-Za-z0-9._-]{1,100}$/).required(),
    }).required(),
  }),
  asyncHandler(workspaceGithubController.importRepository),
);

module.exports = router;
