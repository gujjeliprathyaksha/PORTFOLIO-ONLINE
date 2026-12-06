const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Education = require('../models/Education');
const educationService = require('../services/educationService');
const contentAssetHooks = require('../services/contentAssetHooks');
const { schemas } = require('../validators/contentValidators');

const education = crudFactory({
  model: Education,
  resourceName: 'education',
  allowedFilters: ['level', 'isVisible'],
  publicSort: { order: 1, startYear: -1, _id: 1 },
  beforeSave: educationService.beforeSave,
  afterSave: contentAssetHooks.afterSave,
  afterDelete: contentAssetHooks.afterDelete,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.educationList),
  asyncHandler(education.publicList),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.educationAdminList),
  asyncHandler(education.list),
);
adminRouter.post(
  '/',
  validate(schemas.educationCreate),
  asyncHandler(education.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(education.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.educationVisibility),
  asyncHandler(education.toggleVisibility),
);
adminRouter.get(
  '/:id',
  validate(schemas.educationId),
  asyncHandler(education.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.educationUpdate),
  asyncHandler(education.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.educationId),
  asyncHandler(education.remove),
);

module.exports = { adminRouter, publicRouter };
