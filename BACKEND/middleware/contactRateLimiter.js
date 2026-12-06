const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const contactRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, _res, next) {
    next(new ApiError(429, 'RATE_LIMITED', 'Too many contact submissions; try again later'));
  },
});

module.exports = contactRateLimiter;
