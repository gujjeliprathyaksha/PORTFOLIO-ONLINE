const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const Service = require('../models/Service');
const serviceService = require('../services/serviceService');
const { schemas } = require('../validators/contentValidators');
const { getService, listServices } = require('../controllers/portfolioContentController');

const services = crudFactory({
  model: Service,
  resourceName: 'service',
  allowedFilters: ['status', 'isVisible'],
  beforeSave: serviceService.beforeSave,
  afterSave: null,
  afterDelete: null,
});

const publicRouter = express.Router();
publicRouter.get('/', validate(schemas.serviceList), asyncHandler(listServices));
publicRouter.get('/:slug', validate(schemas.serviceSlug), asyncHandler(getService));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', validate(schemas.serviceAdminList), asyncHandler(services.list));
adminRouter.post('/', validate(schemas.serviceCreate), asyncHandler(services.create));
adminRouter.patch('/reorder', validate(schemas.reorder), asyncHandler(services.reorder));
adminRouter.patch('/:id/status', validate(schemas.serviceStatus), asyncHandler(services.update));
adminRouter.patch('/:id/visibility', validate(schemas.serviceVisibility), asyncHandler(services.toggleVisibility));
adminRouter.get('/:id', validate(schemas.serviceId), asyncHandler(services.get));
adminRouter.patch('/:id', validate(schemas.serviceUpdate), asyncHandler(services.update));
adminRouter.delete('/:id', validate(schemas.serviceId), asyncHandler(services.remove));

module.exports = { adminRouter, publicRouter };
