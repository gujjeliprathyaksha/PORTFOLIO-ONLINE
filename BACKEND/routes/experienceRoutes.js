const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Experience = require('../models/Experience');
const experienceService = require('../services/experienceService');
const { schemas } = require('../validators/contentValidators');

const experiences = crudFactory({
  model: Experience,
  resourceName: 'experience',
  allowedFilters: ['type', 'isVisible'],
  publicSort: { isCurrent: -1, startDate: -1, _id: 1 },
  beforeSave: experienceService.beforeSave,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.experienceList),
  asyncHandler(experiences.publicList),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.experienceAdminList),
  asyncHandler(experiences.list),
);
adminRouter.post(
  '/',
  validate(schemas.experienceCreate),
  asyncHandler(experiences.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(experiences.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.experienceVisibility),
  asyncHandler(experiences.toggleVisibility),
);
adminRouter.get(
  '/:id',
  validate(schemas.experienceId),
  asyncHandler(experiences.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.experienceUpdate),
  asyncHandler(experiences.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.experienceId),
  asyncHandler(experiences.remove),
);

module.exports = { adminRouter, publicRouter };
