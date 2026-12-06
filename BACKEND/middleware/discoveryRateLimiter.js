const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const discoverySearchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, _res, next) {
    next(new ApiError(429, 'RATE_LIMITED', 'Too many discovery requests'));
  },
});

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, _res, next) {
    next(new ApiError(429, 'RATE_LIMITED', 'Too many reports submitted'));
  },
});

module.exports = { discoverySearchLimiter, reportLimiter };
