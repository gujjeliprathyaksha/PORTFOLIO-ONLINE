const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { workspaceSchemas } = require('../validators/contentValidators');
const workspaceProfileController = require('../controllers/workspaceProfileController');
const workspacePortfolioController = require('../controllers/workspacePortfolioController');

const router = express.Router();
router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get('/profile', asyncHandler(workspaceProfileController.getProfile));
router.put(
  '/profile',
  validate(workspaceSchemas.profile),
  asyncHandler(workspaceProfileController.putProfile),
);
router.delete('/profile', asyncHandler(workspaceProfileController.deleteProfile));
router.delete('/profile/photo', asyncHandler(workspaceProfileController.removeProfilePhoto));
router.get('/settings', asyncHandler(workspaceProfileController.getSettings));
router.put(
  '/settings',
  validate(workspaceSchemas.settings),
  asyncHandler(workspaceProfileController.putSettings),
);
router.delete('/settings', asyncHandler(workspaceProfileController.deleteSettings));
router.patch(
  '/publication',
  validate({
    body: Joi.object({ isPublished: Joi.boolean().required() }).required(),
  }),
  asyncHandler(workspaceProfileController.setPublication),
);
router.get('/portfolio/preview', asyncHandler(workspacePortfolioController.getOwnerPreview));
router.put(
  '/slug',
  validate({
    body: Joi.object({
      publicSlug: Joi.string()
        .pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .min(3)
        .max(50)
        .required(),
    }).required(),
  }),
  asyncHandler(workspaceProfileController.setPublicSlug),
);

module.exports = router;
