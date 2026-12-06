const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const RefreshToken = require('../models/RefreshToken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const REFRESH_TOKEN_BYTES = 64;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(admin) {
  return jwt.sign(
    { sub: admin.id, role: admin.role },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpires },
  );
}

function newRefreshToken(admin) {
  const token = crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
  const expiresAt = new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000);
  const document = new RefreshToken({
    admin: admin._id,
    tokenHash: hashToken(token),
    generation: admin.refreshTokenVersion || 0,
    expiresAt,
  });

  return { token, document };
}

async function createRefreshToken(admin) {
  const created = newRefreshToken(admin);
  await created.document.save();
  return { token: created.token, expiresAt: created.document.expiresAt };
}

async function revokeAllRefreshTokens(adminId) {
  await Admin.updateOne({ _id: adminId }, { $inc: { refreshTokenVersion: 1 } });
  await RefreshToken.updateMany(
    { admin: adminId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

async function revokeOtherRefreshTokens(adminId, currentToken) {
  const updatedAdmin = await Admin.findByIdAndUpdate(
    adminId,
    { $inc: { refreshTokenVersion: 1 } },
    { new: true },
  ).select('+refreshTokenVersion');
  const currentHash = currentToken ? hashToken(currentToken) : null;

  await RefreshToken.updateMany({
    admin: adminId,
    revokedAt: null,
    ...(currentHash ? { tokenHash: { $ne: currentHash } } : {}),
  }, {
    $set: { revokedAt: new Date() },
  });

  if (currentHash) {
    await RefreshToken.updateOne({
      admin: adminId,
      tokenHash: currentHash,
      revokedAt: null,
    }, {
      $set: { generation: updatedAdmin.refreshTokenVersion },
    });
  }
}

async function revokeRefreshToken(adminId, token) {
  if (!token) return;

  await RefreshToken.updateOne({
    admin: adminId,
    tokenHash: hashToken(token),
    revokedAt: null,
  }, {
    $set: { revokedAt: new Date() },
  });
}

async function rotateRefreshToken(token) {
  if (!token) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'A refresh token is required');
  }

  const tokenHash = hashToken(token);
  const stored = await RefreshToken.findOne({ tokenHash }).select('+tokenHash');
  if (!stored) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'The refresh token is invalid');
  }

  const admin = await Admin.findById(stored.admin).select('+refreshTokenVersion');
  if (!admin) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'The refresh token is invalid');
  }

  if (stored.revokedAt || stored.generation !== (admin.refreshTokenVersion || 0)) {
    await revokeAllRefreshTokens(admin._id);
    throw new ApiError(401, 'REFRESH_TOKEN_REUSED', 'Refresh token reuse detected');
  }
  if (stored.expiresAt <= new Date()) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'The refresh token has expired');
  }
  if (!admin.isActive) {
    await revokeAllRefreshTokens(admin._id);
    throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account is disabled');
  }

  const now = new Date();
  const claimed = await RefreshToken.findOneAndUpdate({
    _id: stored._id,
    revokedAt: null,
    generation: admin.refreshTokenVersion || 0,
    expiresAt: { $gt: now },
  }, {
    $set: { revokedAt: now },
  }, { new: true });

  if (!claimed) {
    await revokeAllRefreshTokens(admin._id);
    throw new ApiError(401, 'REFRESH_TOKEN_REUSED', 'Refresh token reuse detected');
  }

  const created = newRefreshToken(admin);
  claimed.replacedBy = created.document._id;
  await claimed.save();
  await created.document.save();

  const currentAdmin = await Admin.findById(admin._id).select('+refreshTokenVersion');
  if (!currentAdmin || currentAdmin.refreshTokenVersion !== (admin.refreshTokenVersion || 0)) {
    await RefreshToken.updateOne(
      { _id: created.document._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new ApiError(401, 'REFRESH_TOKEN_REUSED', 'Refresh token reuse detected');
  }

  return { admin: currentAdmin, token: created.token, expiresAt: created.document.expiresAt };
}

function createResetToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: hashToken(token) };
}

module.exports = {
  createRefreshToken,
  createResetToken,
  hashToken,
  revokeAllRefreshTokens,
  revokeOtherRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
};
