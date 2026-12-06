const ApiError = require('../utils/ApiError');

function authorize(...roles) {
  return function authorizeRole(req, _res, next) {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return next(new ApiError(403, 'FORBIDDEN', 'You are not allowed to perform this action'));
    }

    return next();
  };
}

module.exports = authorize;
