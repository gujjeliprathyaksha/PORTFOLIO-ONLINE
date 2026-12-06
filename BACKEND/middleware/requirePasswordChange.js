const ApiError = require('../utils/ApiError');

function requirePasswordChange(req, _res, next) {
  if (req.admin && req.admin.mustChangePassword) {
    return next(new ApiError(
      403,
      'MUST_CHANGE_PASSWORD',
      'Change your temporary password before continuing',
    ));
  }

  return next();
}

module.exports = requirePasswordChange;
