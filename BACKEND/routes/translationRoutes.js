const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/contentValidators');
const translationController = require('../controllers/translationController');

const publicRouter = express.Router();
publicRouter.get(
  '/:lang',
  validate(schemas.translationLanguage),
  asyncHandler(translationController.getTranslation),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/:lang',
  validate(schemas.translationLanguage),
  asyncHandler(translationController.getTranslation),
);
adminRouter.put(
  '/:lang',
  validate(schemas.translationPut),
  asyncHandler(translationController.putTranslation),
);

module.exports = { adminRouter, publicRouter };
