const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Achievement = require('../models/Achievement');
const achievementService = require('../services/achievementService');
const contentAssetHooks = require('../services/contentAssetHooks');
const { schemas } = require('../validators/contentValidators');

const achievements = crudFactory({
  model: Achievement,
  resourceName: 'achievement',
  allowedFilters: ['type', 'isVisible'],
  publicSort: { date: -1, _id: 1 },
  beforeSave: achievementService.beforeSave,
  afterSave: contentAssetHooks.afterSave,
  afterDelete: contentAssetHooks.afterDelete,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.achievementList),
  asyncHandler(achievements.publicList),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.achievementAdminList),
  asyncHandler(achievements.list),
);
adminRouter.post(
  '/',
  validate(schemas.achievementCreate),
  asyncHandler(achievements.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(achievements.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.achievementVisibility),
  asyncHandler(achievements.toggleVisibility),
);
adminRouter.get(
  '/:id',
  validate(schemas.achievementId),
  asyncHandler(achievements.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.achievementUpdate),
  asyncHandler(achievements.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.achievementId),
  asyncHandler(achievements.remove),
);

module.exports = { adminRouter, publicRouter };
