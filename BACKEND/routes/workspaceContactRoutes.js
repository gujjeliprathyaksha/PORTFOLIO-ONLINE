const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { objectId } = require('../validators/common');
const workspaceContactController = require('../controllers/workspaceContactController');

const router = express.Router();
router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get(
  '/',
  validate({
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
      status: Joi.string().valid('new', 'read', 'replied', 'archived'),
      search: Joi.string().trim().max(100),
    }).required(),
  }),
  asyncHandler(workspaceContactController.list),
);
router.get(
  '/:id',
  validate({ params: Joi.object({ id: objectId.required() }).required() }),
  asyncHandler(workspaceContactController.get),
);
router.patch(
  '/:id/status',
  validate({
    params: Joi.object({ id: objectId.required() }).required(),
    body: Joi.object({
      status: Joi.string().valid('new', 'read', 'replied', 'archived').required(),
    }).required(),
  }),
  asyncHandler(workspaceContactController.updateStatus),
);
router.post(
  '/:id/reply',
  validate({
    params: Joi.object({ id: objectId.required() }).required(),
    body: Joi.object({ body: Joi.string().trim().min(1).max(5000).required() }).required(),
  }),
  asyncHandler(workspaceContactController.reply),
);
router.delete(
  '/:id',
  validate({ params: Joi.object({ id: objectId.required() }).required() }),
  asyncHandler(workspaceContactController.remove),
);

module.exports = router;
