const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, _res, next) {
    next(new ApiError(429, 'RATE_LIMITED', 'Too many AI requests; try again later'));
  },
});

module.exports = aiRateLimiter;
