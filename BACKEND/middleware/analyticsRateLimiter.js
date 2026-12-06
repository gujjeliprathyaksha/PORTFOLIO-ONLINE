const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const analyticsRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, _res, next) {
    next(new ApiError(429, 'RATE_LIMITED', 'Too many analytics events; try again later'));
  },
});

module.exports = analyticsRateLimiter;
