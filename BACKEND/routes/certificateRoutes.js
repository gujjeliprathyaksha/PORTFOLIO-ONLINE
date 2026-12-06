const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Certificate = require('../models/Certificate');
const certificateService = require('../services/certificateService');
const contentAssetHooks = require('../services/contentAssetHooks');
const { schemas } = require('../validators/contentValidators');

const certificates = crudFactory({
  model: Certificate,
  resourceName: 'certificate',
  searchableFields: ['title.en', 'issuer'],
  allowedFilters: ['category', 'isVisible'],
  publicProjection: 'title issuer issueDate expiryDate credentialId verificationUrl image file category order isVisible',
  beforeSave: certificateService.beforeSave,
  afterSave: contentAssetHooks.afterSave,
  afterDelete: contentAssetHooks.afterDelete,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.certificateList),
  asyncHandler(certificates.publicList),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.certificateList),
  asyncHandler(certificates.list),
);
adminRouter.post(
  '/',
  validate(schemas.certificateCreate),
  asyncHandler(certificates.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(certificates.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.certificateVisibility),
  asyncHandler(certificates.toggleVisibility),
);
adminRouter.get(
  '/:id',
  validate(schemas.certificateId),
  asyncHandler(certificates.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.certificateUpdate),
  asyncHandler(certificates.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.certificateId),
  asyncHandler(certificates.remove),
);

module.exports = { adminRouter, publicRouter };
