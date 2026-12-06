const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/contentValidators');
const profileController = require('../controllers/profileController');

const publicRouter = express.Router();
publicRouter.get('/', asyncHandler(profileController.getPublicProfile));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', asyncHandler(profileController.getAdminProfile));
adminRouter.put(
  '/',
  validate(schemas.profile),
  asyncHandler(profileController.putProfile),
);

module.exports = { adminRouter, publicRouter };
