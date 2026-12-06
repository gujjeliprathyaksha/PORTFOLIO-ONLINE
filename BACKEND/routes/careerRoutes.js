const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const CareerMilestone = require('../models/CareerMilestone');
const careerMilestoneService = require('../services/careerMilestoneService');
const { schemas } = require('../validators/contentValidators');

const career = crudFactory({
  model: CareerMilestone,
  resourceName: 'career_milestone',
  allowedFilters: ['type', 'isVisible'],
  beforeSave: careerMilestoneService.beforeSave,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.careerList),
  asyncHandler(career.publicList),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.careerAdminList),
  asyncHandler(career.list),
);
adminRouter.post(
  '/',
  validate(schemas.careerCreate),
  asyncHandler(career.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(career.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.careerVisibility),
  asyncHandler(career.toggleVisibility),
);
adminRouter.get(
  '/:id',
  validate(schemas.careerId),
  asyncHandler(career.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.careerUpdate),
  asyncHandler(career.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.careerId),
  asyncHandler(career.remove),
);

module.exports = { adminRouter, publicRouter };
