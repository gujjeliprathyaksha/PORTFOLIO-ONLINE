const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { setAuthenticatedWorkspaceContext } = require('./workspaceContext');

const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required');
  }

  let payload;
  try {
    payload = jwt.verify(match[1], env.jwtAccessSecret);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(401, 'TOKEN_EXPIRED', 'The access token has expired');
    }

    throw new ApiError(401, 'INVALID_TOKEN', 'The access token is invalid');
  }

  const admin = await Admin.findById(payload.sub);
  if (!admin) {
    throw new ApiError(401, 'INVALID_TOKEN', 'The access token is invalid');
  }
  if (!admin.isActive) {
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account is disabled');
  }

  req.admin = admin;
  setAuthenticatedWorkspaceContext(req, admin);
  return next();
});

module.exports = authenticate;
