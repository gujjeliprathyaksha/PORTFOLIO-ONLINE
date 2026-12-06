const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function getRequestOrigin(req) {
  const origin = req.get('origin');
  if (origin) return origin === 'null' ? '' : origin;

  const referer = req.get('referer');
  if (!referer) return '';

  try {
    return new URL(referer).origin;
  } catch (_error) {
    return '';
  }
}

function csrfProtection(req, _res, next) {
  const requestOrigin = getRequestOrigin(req);
  if (!requestOrigin) return next();

  const allowedOrigins = new Set([
    ...env.corsOrigins,
    env.clientUrl,
  ].filter(Boolean));

  if (!allowedOrigins.has(requestOrigin)) {
    return next(new ApiError(
      403,
      'CSRF_ORIGIN_DENIED',
      'The request origin is not allowed',
    ));
  }

  return next();
}

module.exports = csrfProtection;
