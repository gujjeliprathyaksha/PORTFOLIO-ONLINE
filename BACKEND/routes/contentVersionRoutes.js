const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/adminDataValidators');
const contentVersionController = require('../controllers/contentVersionController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.get(
  '/compare',
  validate(schemas.contentVersionCompare),
  asyncHandler(contentVersionController.compare),
);
router.get(
  '/',
  validate(schemas.contentVersionList),
  asyncHandler(contentVersionController.list),
);
router.post(
  '/:id/restore',
  validate(schemas.contentVersionId),
  asyncHandler(contentVersionController.restore),
);
router.get(
  '/:id',
  validate(schemas.contentVersionId),
  asyncHandler(contentVersionController.get),
);

module.exports = router;
