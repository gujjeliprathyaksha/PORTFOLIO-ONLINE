const Workspace = require('../models/Workspace');
const WorkspaceAsset = require('../models/workspaceScopedModels').WorkspaceAsset;
const {
  WorkspaceProfile,
  WorkspaceSettings,
} = require('../models/workspaceScopedModels');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const profileController = require('./profileController');
const settingsController = require('./settingsController');
const workspaceAssetService = require('../services/workspaceAssetService');
const { getAuthenticatedWorkspaceContext } = require('../middleware/workspaceContext');
const { normalizePublicSlug } = require('../services/workspaceSlugService');

async function getProfile(req, res) {
  const profile = await WorkspaceProfile.findOne(workspaceAssetService.getScope(req));
  if (!profile) throw new ApiError(404, 'NOT_FOUND', 'Profile has not been saved');
  return sendSuccess(res, {
    profile: await workspaceAssetService.serializeDocument(profile, req),
  });
}

async function putProfile(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const data = profileController.sanitizeProfile(req.body);
  const safeData = await workspaceAssetService.validateAssetReferences(data, req);
  let profile = await WorkspaceProfile.findOne(scope);
  const previousPhoto = profile?.photo;
  if (!profile) {
    profile = await WorkspaceProfile.create({
      ...safeData,
      isDiscoverable: false,
      ...scope,
    });
  } else {
    profile.set(safeData);
    profile = await profile.save();
  }
  await deleteReplacedPhoto(previousPhoto, profile.photo, req);
  return sendSuccess(res, {
    profile: await workspaceAssetService.serializeDocument(profile, req),
  });
}

async function deleteReplacedPhoto(previousPhoto, nextPhoto, req) {
  if (!previousPhoto?.publicId || previousPhoto.publicId === nextPhoto?.publicId) return;
  const asset = await WorkspaceAsset.findOne({
    ...workspaceAssetService.getScope(req),
    publicId: previousPhoto.publicId,
  });
  if (asset && !await workspaceAssetService.isReferenced(asset, req)) {
    await workspaceAssetService.deleteAsset(asset, req);
  }
}

async function removeProfilePhoto(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const profile = await WorkspaceProfile.findOne(scope);
  if (!profile) throw new ApiError(404, 'NOT_FOUND', 'Profile has not been saved');
  const previousPhoto = profile.photo;
  if (!previousPhoto?.publicId) {
    return sendSuccess(res, { photo: null, deleted: false });
  }

  profile.photo = null;
  await profile.save();
  await deleteReplacedPhoto(previousPhoto, null, req);
  return sendSuccess(res, {
    photo: null,
    deleted: true,
    profile: await workspaceAssetService.serializeDocument(profile, req),
  });
}

async function deleteProfile(req, res) {
  const profile = await WorkspaceProfile.findOneAndDelete(
    workspaceAssetService.getScope(req),
  );
  if (!profile) throw new ApiError(404, 'NOT_FOUND', 'Profile has not been saved');
  await deleteReplacedPhoto(profile.photo, null, req);
  return sendSuccess(res, { deleted: true });
}

async function getSettings(req, res) {
  const settings = await WorkspaceSettings.findOne(workspaceAssetService.getScope(req))
    || new WorkspaceSettings();
  return sendSuccess(res, {
    settings: await workspaceAssetService.serializeDocument(settings, req),
  });
}

function setNestedFields(document, values, prefix = '') {
  for (const [key, value] of Object.entries(values)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      setNestedFields(document, value, path);
    } else {
      document.set(path, value);
    }
  }
}

async function putSettings(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const data = settingsController.sanitizeSettings(req.body);
  let settings = await WorkspaceSettings.findOne(scope);
  if (!settings) {
    settings = await WorkspaceSettings.create({ ...data, ...scope });
  } else {
    setNestedFields(settings, data);
    settings = await settings.save();
  }
  return sendSuccess(res, {
    settings: await workspaceAssetService.serializeDocument(settings, req),
  });
}

async function deleteSettings(req, res) {
  const settings = await WorkspaceSettings.findOneAndDelete(
    workspaceAssetService.getScope(req),
  );
  if (!settings) throw new ApiError(404, 'NOT_FOUND', 'Settings have not been saved');
  return sendSuccess(res, { deleted: true });
}

async function setPublication(req, res) {
  const context = getAuthenticatedWorkspaceContext(req);
  const workspace = await Workspace.findOne({
    _id: context.id,
    isActive: true,
  });
  if (!workspace || !workspace._id.equals(req.admin._id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Workspace not found');
  }
  if (req.body.isPublished && !workspace.publicSlug) {
    throw new ApiError(
      400,
      'PUBLIC_SLUG_REQUIRED',
      'Set a public portfolio slug before publishing the workspace',
    );
  }
  workspace.isPublished = req.body.isPublished;
  workspace.publishedAt = req.body.isPublished ? new Date() : null;
  await workspace.save();
  return sendSuccess(res, {
    workspace: {
      id: workspace.id,
      isActive: workspace.isActive,
      isPublished: workspace.isPublished,
      publishedAt: workspace.publishedAt,
      updatedAt: workspace.updatedAt,
    },
  });
}

async function setPublicSlug(req, res) {
  const context = getAuthenticatedWorkspaceContext(req);
  const slug = normalizePublicSlug(req.body.publicSlug);
  if (!slug || slug.length < 3 || slug.length > 50 || slug !== req.body.publicSlug) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'The public slug must be 3-50 lowercase letters, numbers, or hyphens');
  }

  const collision = await Workspace.exists({
    publicSlug: slug,
    _id: { $ne: context.id },
  });
  if (collision) {
    throw new ApiError(409, 'SLUG_UNAVAILABLE', 'That public portfolio slug is already in use');
  }

  const workspace = await Workspace.findOne({
    _id: context.id,
    isActive: true,
  });
  if (!workspace || !workspace._id.equals(req.admin._id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Workspace not found');
  }

  workspace.publicSlug = slug;
  try {
    await workspace.save();
  } catch (error) {
    if (error && error.code === 11000) {
      throw new ApiError(409, 'SLUG_UNAVAILABLE', 'That public portfolio slug is already in use');
    }
    throw error;
  }

  return sendSuccess(res, {
    publicSlug: workspace.publicSlug,
    publicUrl: `/portfolio/${workspace.publicSlug}`,
  });
}

module.exports = {
  deleteProfile,
  deleteSettings,
  getProfile,
  getSettings,
  removeProfilePhoto,
  putProfile,
  putSettings,
  setPublication,
  setPublicSlug,
};
