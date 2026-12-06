const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');
const RefreshToken = require('../models/RefreshToken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { hashPassword, isPasswordValid } = require('../utils/password');
const activityService = require('../services/activityService');
const emailService = require('../services/emailService');
const tokenService = require('../services/tokenService');

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing-check', 12);
const GENERIC_CREDENTIALS_MESSAGE = 'Email or password is incorrect';
const FORGOT_PASSWORD_MESSAGE = 'If an account exists for that email, reset instructions will be sent.';

function publicAdmin(admin) {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive,
    mustChangePassword: admin.mustChangePassword,
    lastLoginAt: admin.lastLoginAt,
  };
}

function setRefreshCookie(res, token, expiresAt) {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/api/auth',
    expires: expiresAt,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/api/auth',
  });
}

async function recordLoginFailure(admin, req) {
  let actor = admin;

  if (admin) {
    actor = await Admin.findOneAndUpdate(
      { _id: admin._id },
      { $inc: { failedLoginAttempts: 1 } },
      { new: true },
    );

    if (actor && actor.failedLoginAttempts === 5) {
      actor.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      await actor.save();
    }
  }

  await activityService.log({
    actor: actor ? actor._id : null,
    action: 'login_failure',
    meta: { reason: 'invalid_credentials' },
    req,
  });
}

async function login(req, res) {
  const admin = await Admin.findOne({ email: req.body.email }).select('+passwordHash +refreshTokenVersion');

  if (admin && !admin.isActive) {
    await activityService.log({
      actor: admin._id,
      action: 'login_failure',
      meta: { reason: 'account_disabled' },
      req,
    });
    throw new ApiError(401, 'INVALID_CREDENTIALS', GENERIC_CREDENTIALS_MESSAGE);
  }

  const now = new Date();
  if (admin && admin.lockUntil && admin.lockUntil > now) {
    await activityService.log({
      actor: admin._id,
      action: 'login_failure',
      meta: { reason: 'account_locked' },
      req,
    });
    throw new ApiError(401, 'INVALID_CREDENTIALS', GENERIC_CREDENTIALS_MESSAGE);
  }

  if (admin && admin.lockUntil && admin.lockUntil <= now) {
    admin.lockUntil = null;
    admin.failedLoginAttempts = 0;
    await admin.save();
  }

  const passwordMatches = await bcrypt.compare(
    req.body.password,
    admin ? admin.passwordHash : DUMMY_PASSWORD_HASH,
  );
  if (!admin || !passwordMatches) {
    await recordLoginFailure(admin, req);
    throw new ApiError(401, 'INVALID_CREDENTIALS', GENERIC_CREDENTIALS_MESSAGE);
  }

  admin.failedLoginAttempts = 0;
  admin.lastLoginAt = now;
  await admin.save();

  const refresh = await tokenService.createRefreshToken(admin);
  setRefreshCookie(res, refresh.token, refresh.expiresAt);
  const accessToken = tokenService.signAccessToken(admin);

  await activityService.log({
    actor: admin._id,
    action: 'login_success',
    req,
  });

  return sendSuccess(res, { accessToken, admin: publicAdmin(admin) });
}

async function refresh(req, res) {
  const rotated = await tokenService.rotateRefreshToken(req.cookies.refreshToken);
  setRefreshCookie(res, rotated.token, rotated.expiresAt);
  return sendSuccess(res, {
    accessToken: tokenService.signAccessToken(rotated.admin),
    admin: publicAdmin(rotated.admin),
  });
}

async function logout(req, res) {
  const rawToken = req.cookies.refreshToken;
  let actor = null;

  if (rawToken) {
    const stored = await RefreshToken.findOne({
      tokenHash: tokenService.hashToken(rawToken),
    });

    if (stored) {
      actor = stored.admin;
      await tokenService.revokeRefreshToken(stored.admin, rawToken);
    }
  }

  clearRefreshCookie(res);
  if (actor) {
    await activityService.log({ actor, action: 'logout', req });
  }

  return sendSuccess(res, { message: 'Logged out successfully' });
}

async function me(req, res) {
  return sendSuccess(res, { admin: publicAdmin(req.admin) });
}

async function changePassword(req, res) {
  if (!isPasswordValid(req.body.newPassword)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 10 characters and contain a letter and a number',
    );
  }

  const admin = await Admin.findById(req.admin._id).select('+passwordHash');
  if (!admin || !(await bcrypt.compare(req.body.currentPassword, admin.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect');
  }

  admin.passwordHash = await hashPassword(req.body.newPassword);
  admin.mustChangePassword = false;
  admin.failedLoginAttempts = 0;
  admin.lockUntil = null;
  await admin.save();
  await tokenService.revokeOtherRefreshTokens(admin._id, req.cookies.refreshToken);

  await activityService.log({
    actor: admin._id,
    action: 'password_change',
    req,
  });

  return sendSuccess(res, { message: 'Password changed successfully' });
}

async function forgotPassword(req, res) {
  const admin = await Admin.findOne({ email: req.body.email });

  if (admin) {
    const reset = tokenService.createResetToken();
    admin.resetTokenHash = reset.tokenHash;
    admin.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await admin.save();

    const resetUrl = `${env.clientUrl.replace(/\/$/, '')}/admin/reset-password?token=${reset.token}`;
    try {
      await emailService.sendPasswordReset(admin.email, resetUrl);
    } catch (_error) {
      console.error('Password reset email delivery failed');
    }
  }

  return sendSuccess(res, { message: FORGOT_PASSWORD_MESSAGE });
}

async function resetPassword(req, res) {
  if (!isPasswordValid(req.body.newPassword)) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 10 characters and contain a letter and a number',
    );
  }

  const tokenHash = tokenService.hashToken(req.body.token);
  const admin = await Admin.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpires: { $gt: new Date() },
  }).select('+resetTokenHash +resetTokenExpires');

  if (!admin) {
    throw new ApiError(400, 'INVALID_RESET_TOKEN', 'The password reset token is invalid or expired');
  }

  admin.passwordHash = await hashPassword(req.body.newPassword);
  admin.resetTokenHash = null;
  admin.resetTokenExpires = null;
  admin.failedLoginAttempts = 0;
  admin.lockUntil = null;
  admin.mustChangePassword = false;
  await admin.save();
  await tokenService.revokeAllRefreshTokens(admin._id);

  await activityService.log({
    actor: admin._id,
    action: 'password_reset',
    req,
  });

  return sendSuccess(res, { message: 'Password reset successfully' });
}

module.exports = {
  changePassword,
  clearRefreshCookie,
  forgotPassword,
  login,
  logout,
  me,
  publicAdmin,
  refresh,
  resetPassword,
  setRefreshCookie,
};
