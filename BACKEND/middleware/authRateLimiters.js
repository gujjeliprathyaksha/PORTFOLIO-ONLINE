const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

function createLimiter(windowMs, limit, code, message) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, _res, next) {
      next(new ApiError(429, code, message));
    },
  });
}

const loginLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  'LOGIN_RATE_LIMITED',
  'Too many login attempts; try again later',
);
const forgotPasswordLimiter = createLimiter(
  60 * 60 * 1000,
  5,
  'FORGOT_PASSWORD_RATE_LIMITED',
  'Too many password reset requests; try again later',
);

module.exports = { loginLimiter, forgotPasswordLimiter };
