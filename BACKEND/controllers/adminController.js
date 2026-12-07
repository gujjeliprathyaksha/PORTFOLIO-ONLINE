const crypto = require('crypto');
const Admin = require('../models/Admin');
const Workspace = require('../models/Workspace');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { hashPassword } = require('../utils/password');
const activityService = require('../services/activityService');
const tokenService = require('../services/tokenService');
const { publicAdmin } = require('./authController');
const { generatePublicSlug } = require('../services/workspaceSlugService');

async function createAdmin(req, res) {
  const temporaryPassword = `A1${crypto.randomBytes(24).toString('hex')}`;
  const admin = await Admin.create({
    name: req.body.name,
    email: req.body.email,
    passwordHash: await hashPassword(temporaryPassword),
    role: 'admin',
    mustChangePassword: true,
  });

  await activityService.log({
    actor: req.admin._id,
    action: 'admin_created',
    entityType: 'admin',
    entityId: admin._id,
    meta: { role: admin.role },
    req,
  });

  return sendSuccess(res, {
    admin: publicAdmin(admin),
    temporaryPassword,
  }, 201);
}

async function createWorkspaceOwner(req, res) {
  const temporaryPassword = `A1${crypto.randomBytes(24).toString('hex')}`;
  const admin = await Admin.create({
    name: req.body.name,
    email: req.body.email,
    passwordHash: await hashPassword(temporaryPassword),
    role: 'workspace-owner',
    mustChangePassword: true,
  });

  let workspace;
  try {
    workspace = await Workspace.create({
      _id: admin._id,
      publicSlug: await generatePublicSlug(req.body.name),
      assetStorageKey: crypto.randomUUID(),
    });
  } catch (error) {
    await Admin.deleteOne({ _id: admin._id });
    throw error;
  }

  await activityService.log({
    actor: req.admin._id,
    action: 'workspace_owner_created',
    entityType: 'workspace',
    entityId: workspace._id,
    meta: { role: admin.role },
    req,
  });

  return sendSuccess(res, {
    admin: publicAdmin(admin),
    workspace: {
      id: workspace.id,
      publicSlug: workspace.publicSlug,
      publicUrl: `/portfolio/${workspace.publicSlug}`,
    },
    temporaryPassword,
  }, 201);
}

async function updateAdminStatus(req, res) {
  const admin = await Admin.findById(req.params.id);
  if (!admin) {
    throw new ApiError(404, 'NOT_FOUND', 'Admin account not found');
  }
  if (!req.body.isActive && admin._id.equals(req.admin._id)) {
    throw new ApiError(400, 'CANNOT_DISABLE_SELF', 'A superadmin cannot disable their own account');
  }

  admin.isActive = req.body.isActive;
  await admin.save();
  if (!admin.isActive) {
    await tokenService.revokeAllRefreshTokens(admin._id);
  }

  await activityService.log({
    actor: req.admin._id,
    action: 'admin_status_changed',
    entityType: 'admin',
    entityId: admin._id,
    meta: { isActive: admin.isActive },
    req,
  });

  return sendSuccess(res, { admin: publicAdmin(admin) });
}

module.exports = { createAdmin, createWorkspaceOwner, updateAdminStatus };
