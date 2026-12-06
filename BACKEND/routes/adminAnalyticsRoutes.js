const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/analyticsValidators');
const analyticsController = require('../controllers/analyticsController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.get(
  '/summary',
  validate(schemas.dateRange),
  asyncHandler(analyticsController.summary),
);
router.get(
  '/timeseries',
  validate(schemas.timeseries),
  asyncHandler(analyticsController.timeseries),
);

module.exports = router;
