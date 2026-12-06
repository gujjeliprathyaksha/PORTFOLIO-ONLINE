const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const CustomSection = require('../models/CustomSection');
const customSectionService = require('../services/customSectionService');
const { schemas } = require('../validators/contentValidators');
const { getCustomSection, listCustomSections } = require('../controllers/portfolioContentController');

const sections = crudFactory({
  model: CustomSection,
  resourceName: 'custom_section',
  allowedFilters: ['status', 'isVisible'],
  beforeSave: customSectionService.beforeSave,
});

const publicRouter = express.Router();
publicRouter.get('/', validate(schemas.customSectionList), asyncHandler(listCustomSections));
publicRouter.get('/:key', validate(schemas.customSectionKey), asyncHandler(getCustomSection));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', validate(schemas.customSectionAdminList), asyncHandler(sections.list));
adminRouter.post('/', validate(schemas.customSectionCreate), asyncHandler(sections.create));
adminRouter.patch('/reorder', validate(schemas.reorder), asyncHandler(sections.reorder));
adminRouter.patch('/:id/status', validate(schemas.customSectionStatus), asyncHandler(sections.update));
adminRouter.patch('/:id/visibility', validate(schemas.customSectionVisibility), asyncHandler(sections.toggleVisibility));
adminRouter.get('/:id', validate(schemas.customSectionId), asyncHandler(sections.get));
adminRouter.patch('/:id', validate(schemas.customSectionUpdate), asyncHandler(sections.update));
adminRouter.delete('/:id', validate(schemas.customSectionId), asyncHandler(sections.remove));

module.exports = { adminRouter, publicRouter };
