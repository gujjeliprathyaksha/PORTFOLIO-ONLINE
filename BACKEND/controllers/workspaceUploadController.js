const path = require('path');
const WorkspaceAsset = require('../models/workspaceScopedModels').WorkspaceAsset;
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { validateFileSignature } = require('../utils/fileSignature');
const cloudinaryService = require('../services/cloudinaryService');
const workspaceAssetService = require('../services/workspaceAssetService');

function validateFileName(fileName) {
  return typeof fileName === 'string'
    && fileName.length <= 255
    && /^[\x20-\x7e]+$/.test(fileName)
    && !fileName.includes('/')
    && !fileName.includes('\\');
}

async function upload(req, res) {
  const file = req.file;
  if (!file) {
    throw new ApiError(400, 'FILE_REQUIRED', 'A file is required');
  }
  if (!validateFileName(file.originalname)) {
    throw new ApiError(400, 'INVALID_FILE_NAME', 'The uploaded file name is invalid');
  }
  if (!validateFileSignature(file.buffer, file.mimetype)) {
    throw new ApiError(415, 'UNSUPPORTED_FILE_TYPE', 'The file content does not match a supported type');
  }
  const extension = path.extname(file.originalname).toLowerCase();
  const supportedExtensions = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'application/pdf': ['.pdf'],
  };
  if (!supportedExtensions[file.mimetype]?.includes(extension)) {
    throw new ApiError(415, 'UNSUPPORTED_FILE_TYPE', 'The file extension does not match its content type');
  }
  if (!cloudinaryService.isWorkspacePrivateDeliveryConfigured()) {
    throw new ApiError(
      503,
      'PRIVATE_ASSET_DELIVERY_UNAVAILABLE',
      'Private workspace asset delivery is not configured',
    );
  }

  const uploaded = await cloudinaryService.uploadWorkspaceBuffer(
    file.buffer,
    req.workspace.id,
    req.workspace.assetStorageKey,
  );
  let asset;
  try {
    asset = await WorkspaceAsset.create({
      ...workspaceAssetService.getScope(req),
      ...uploaded,
      originalName: file.originalname,
    });
  } catch (error) {
    await cloudinaryService.destroyWorkspaceAsset(
      uploaded.publicId,
      uploaded.resourceType,
      req.workspace.id,
    );
    throw error;
  }

  return sendSuccess(res, { asset: await workspaceAssetService.serializeAsset(asset) }, 201);
}

async function list(req, res) {
  const assets = await WorkspaceAsset.find(workspaceAssetService.getScope(req))
    .sort({ createdAt: -1, _id: 1 });
  return sendSuccess(res, {
    items: await Promise.all(assets.map(workspaceAssetService.serializeAsset)),
  });
}

async function get(req, res) {
  const asset = await WorkspaceAsset.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!asset) throw new ApiError(404, 'NOT_FOUND', 'Workspace asset not found');
  return sendSuccess(res, { asset: await workspaceAssetService.serializeAsset(asset) });
}

async function download(req, res) {
  const asset = await WorkspaceAsset.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!asset) throw new ApiError(404, 'NOT_FOUND', 'Workspace asset not found');
  return res.redirect(302, cloudinaryService.workspaceAssetUrl(asset));
}

async function remove(req, res) {
  const asset = await WorkspaceAsset.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!asset) throw new ApiError(404, 'NOT_FOUND', 'Workspace asset not found');
  await workspaceAssetService.deleteAsset(asset, req);
  return sendSuccess(res, { id: asset.id, deleted: true });
}

module.exports = { download, get, list, remove, upload };
