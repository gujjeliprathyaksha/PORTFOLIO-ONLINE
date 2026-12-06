const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const ConnectedAccount = require('../models/ConnectedAccount');
const controller = require('../controllers/connectedAccountController');
const schemas = require('../validators/connectedAccountValidators');

const accounts = crudFactory({
  model: ConnectedAccount,
  resourceName: 'connected_account',
  searchableFields: ['platformName', 'username', 'platform'],
  allowedFilters: ['platform', 'visibility'],
  beforeSave: controller.beforeSave,
});

const publicRouter = express.Router();
publicRouter.get('/', validate({ query: schemas.publicList }), asyncHandler(controller.listPublic));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', validate({ query: schemas.adminList }), asyncHandler(accounts.list));
adminRouter.post('/', validate({ body: schemas.create }), asyncHandler(accounts.create));
adminRouter.patch('/reorder', validate({ body: schemas.reorder }), asyncHandler(accounts.reorder));
adminRouter.get('/:id', validate({ params: schemas.id }), asyncHandler(accounts.get));
adminRouter.patch(
  '/:id/visibility',
  validate({ params: schemas.id, body: schemas.visibility }),
  asyncHandler(accounts.update),
);
adminRouter.patch(
  '/:id',
  validate({ params: schemas.id, body: schemas.update }),
  asyncHandler(accounts.update),
);
adminRouter.delete('/:id', validate({ params: schemas.id }), asyncHandler(accounts.remove));

module.exports = { adminRouter, publicRouter };
