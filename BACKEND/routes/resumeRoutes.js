const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Resume = require('../models/Resume');
const resumeService = require('../services/resumeService');
const contentAssetHooks = require('../services/contentAssetHooks');
const { schemas } = require('../validators/contentValidators');
const resumeController = require('../controllers/resumeController');
const resumePdfController = require('../controllers/resumePdfController');

const resumes = crudFactory({
  model: Resume,
  resourceName: 'resume',
  beforeSave: resumeService.beforeSave,
  beforeDelete: resumeService.beforeDelete,
  afterSave: contentAssetHooks.afterSave,
  afterDelete: contentAssetHooks.afterDelete,
});

const publicRouter = express.Router();
publicRouter.get(
  '/generate',
  validate(schemas.resumeGenerate),
  asyncHandler(resumePdfController.generateResume),
);
publicRouter.get('/', asyncHandler(resumeController.getActiveResume));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', asyncHandler(resumes.list));
adminRouter.post(
  '/',
  validate(schemas.resumeCreate),
  asyncHandler(resumes.create),
);
adminRouter.patch(
  '/:id/activate',
  validate(schemas.resumeActivate),
  asyncHandler(resumeController.activateResume),
);
adminRouter.get(
  '/:id',
  validate(schemas.resumeId),
  asyncHandler(resumes.get),
);
adminRouter.delete(
  '/:id',
  validate(schemas.resumeId),
  asyncHandler(resumes.remove),
);

module.exports = { adminRouter, publicRouter };
