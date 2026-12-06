const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/adminDataValidators');
const activityLogController = require('../controllers/activityLogController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.get(
  '/',
  validate(schemas.activityLogList),
  asyncHandler(activityLogController.list),
);

module.exports = router;
