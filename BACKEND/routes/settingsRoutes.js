const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/contentValidators');
const settingsController = require('../controllers/settingsController');

const publicRouter = express.Router();
publicRouter.get('/public', asyncHandler(settingsController.getPublicSettings));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', asyncHandler(settingsController.getAdminSettings));
adminRouter.put(
  '/',
  validate(schemas.settings),
  asyncHandler(settingsController.putSettings),
);

module.exports = { adminRouter, publicRouter };
