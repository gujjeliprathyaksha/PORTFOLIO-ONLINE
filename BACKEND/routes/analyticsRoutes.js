const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const analyticsRateLimiter = require('../middleware/analyticsRateLimiter');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/analyticsValidators');
const analyticsController = require('../controllers/analyticsController');

const publicRouter = express.Router();
publicRouter.post(
  '/track',
  analyticsRateLimiter,
  validate(schemas.track),
  asyncHandler(analyticsController.track),
);

module.exports = { publicRouter };
