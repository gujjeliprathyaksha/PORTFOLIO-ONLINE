const {
  WorkspaceAchievement,
  WorkspaceAsset,
  WorkspaceCertificate,
  WorkspaceConnectedAccount,
  WorkspaceEducation,
  WorkspaceProfile,
  WorkspaceProject,
  WorkspaceResume,
  WorkspaceSettings,
} = require('../models/workspaceScopedModels');
const ApiError = require('../utils/ApiError');
const cloudinaryService = require('./cloudinaryService');

const referencedAssetPaths = new Map([
  [WorkspaceProfile, ['photo.publicId', 'seo.ogImage.publicId']],
  [WorkspaceProject, ['screenshots.publicId', 'architectureImage.publicId', 'thumbnail.publicId']],
  [WorkspaceCertificate, ['image.publicId', 'file.publicId']],
  [WorkspaceAchievement, ['image.publicId', 'proofDocument.publicId']],
  [WorkspaceEducation, ['supportingDocuments.publicId']],
  [WorkspaceResume, ['file.publicId']],
  [WorkspaceSettings, []],
  [WorkspaceConnectedAccount, []],
]);

function getScope(req) {
  if (!req.admin || !req.workspace
    || req.admin.role !== 'workspace-owner'
    || req.workspace.adminId !== req.admin.id) {
    throw new ApiError(403, 'FORBIDDEN', 'Workspace ownership is required');
  }
  return {
    workspaceId: req.workspace.id,
    ownerUserId: req.admin._id,
  };
}

function collectAssetReferences(value, output = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectAssetReferences(item, output));
    return output;
  }
  if (!value || typeof value !== 'object') return output;

  if (typeof value.publicId === 'string'
    && value.publicId
    && typeof value.resourceType === 'string') {
    output.push(value);
    return output;
  }

  Object.values(value).forEach((item) => collectAssetReferences(item, output));
  return output;
}

function visitAssetReferences(value, assetMap, signUrls = true, exposePublicId = true) {
  if (Array.isArray(value)) {
    return value.map((item) => visitAssetReferences(item, assetMap, signUrls, exposePublicId));
  }
  if (!value || typeof value !== 'object') return value;
  if (value instanceof Date || Buffer.isBuffer(value) || value._bsontype === 'ObjectId') {
    return value;
  }

  if (typeof value.publicId === 'string' && typeof value.resourceType === 'string') {
    const asset = assetMap.get(value.publicId);
    if (!asset
      || asset.resourceType !== value.resourceType
      || (value.format !== undefined && asset.format !== value.format)
      || (value.bytes !== undefined && asset.bytes !== value.bytes)) {
      throw new ApiError(404, 'ASSET_NOT_FOUND', 'Workspace asset not found');
    }
    const serialized = {
      ...value,
      url: signUrls
        ? cloudinaryService.workspaceAssetUrl(asset)
        : `https://private.invalid/${encodeURIComponent(asset.publicId)}`,
      publicId: asset.publicId,
      resourceType: asset.resourceType,
      format: asset.format,
      bytes: asset.bytes,
    };
    if (!exposePublicId) delete serialized.publicId;
    return serialized;
  }

  return Object.fromEntries(
    Object.entries(value).map(
      ([key, item]) => [key, visitAssetReferences(item, assetMap, signUrls, exposePublicId)],
    ),
  );
}

async function validateAssetReferences(data, req) {
  function rejectUnregisteredAssetUrls(value) {
    if (Array.isArray(value)) {
      value.forEach(rejectUnregisteredAssetUrls);
      return;
    }
    if (!value || typeof value !== 'object') return;
    if (typeof value.resourceType === 'string'
      && typeof value.url === 'string'
      && value.url
      && !value.publicId) {
      throw new ApiError(400, 'INVALID_ASSET_REFERENCE', 'Workspace assets must be uploaded first');
    }
    Object.values(value).forEach(rejectUnregisteredAssetUrls);
  }
  rejectUnregisteredAssetUrls(data);

  const references = collectAssetReferences(data);
  const publicIds = [...new Set(references.map((asset) => asset.publicId))];
  if (publicIds.length === 0) return data;

  const assets = await WorkspaceAsset.find({
    ...getScope(req),
    publicId: { $in: publicIds },
  });
  const assetMap = new Map(assets.map((asset) => [asset.publicId, asset]));
  return visitAssetReferences(data, assetMap, false);
}

async function serializeDocument(document, req, scopeOverride, options = {}) {
  const plain = document.toObject
    ? document.toObject({ depopulate: true, flattenMaps: true, versionKey: false })
    : document;
  delete plain.workspaceId;
  delete plain.ownerUserId;
  delete plain.parsedText;
  const references = collectAssetReferences(plain);
  const publicIds = [...new Set(references.map((asset) => asset.publicId))];
  if (publicIds.length === 0) return plain;

  const assets = await WorkspaceAsset.find({
    ...(scopeOverride || getScope(req)),
    publicId: { $in: publicIds },
  });
  const assetMap = new Map(assets.map((asset) => [asset.publicId, asset]));
  return visitAssetReferences(plain, assetMap, true, options.exposePublicId !== false);
}

async function serializeAsset(asset) {
  return {
    id: asset.id,
    publicId: asset.publicId,
    resourceType: asset.resourceType,
    format: asset.format,
    bytes: asset.bytes,
    originalName: asset.originalName,
    url: cloudinaryService.workspaceAssetUrl(asset),
    createdAt: asset.createdAt,
  };
}

async function isReferenced(asset, req) {
  const scope = getScope(req);
  for (const [model, paths] of referencedAssetPaths.entries()) {
    if (paths.length === 0) continue;
    const query = {
      ...scope,
      $or: paths.map((path) => ({ [path]: asset.publicId })),
    };
    if (await model.exists(query)) return true;
  }
  return false;
}

async function deleteAsset(asset, req) {
  if (await isReferenced(asset, req)) {
    throw new ApiError(409, 'ASSET_IN_USE', 'Remove this asset from portfolio content before deleting it');
  }

  const result = await cloudinaryService.destroyWorkspaceAsset(
    asset.publicId,
    asset.resourceType,
    req.workspace.id,
    req.workspace.assetStorageKey,
  );
  if (result.result !== 'ok') {
    throw new ApiError(502, 'CLOUDINARY_DELETE_FAILED', 'Cloudinary did not delete the workspace asset');
  }
  await asset.deleteOne();
}

module.exports = {
  deleteAsset,
  getScope,
  isReferenced,
  serializeAsset,
  serializeDocument,
  validateAssetReferences,
};
