const crypto = require('crypto');
const { Readable } = require('stream');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

cloudinary.config({
  cloud_name: env.cloudinaryCloudName,
  api_key: env.cloudinaryApiKey,
  api_secret: env.cloudinaryApiSecret,
});

function isConfigured() {
  return Boolean(
    env.cloudinaryCloudName
    && env.cloudinaryApiKey
    && env.cloudinaryApiSecret,
  );
}

function ensureConfigured() {
  if (!isConfigured()) {
    throw new ApiError(503, 'CLOUDINARY_UNAVAILABLE', 'Cloudinary is not configured');
  }
}

function uploadBuffer(buffer, folder) {
  ensureConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream({
      resource_type: 'auto',
      folder: `portfolio/${folder}`,
    }, (error, result) => {
      if (error || !result) {
        return reject(new ApiError(502, 'CLOUDINARY_UPLOAD_FAILED', 'Cloudinary upload failed'));
      }

      return resolve({
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        format: result.format,
        bytes: result.bytes,
      });
    });

    const source = Readable.from([buffer]);
    source.on('error', () => reject(new ApiError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary upload failed',
    )));
    uploadStream.on('error', () => reject(new ApiError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary upload failed',
    )));
    source.pipe(uploadStream);
  });
}

function isWorkspacePrivateDeliveryConfigured() {
  return isConfigured() && Boolean(env.cloudinaryAuthTokenKey);
}

function ensureWorkspacePrivateDeliveryConfigured() {
  if (!isWorkspacePrivateDeliveryConfigured()) {
    throw new ApiError(
      503,
      'PRIVATE_ASSET_DELIVERY_UNAVAILABLE',
      'Private workspace asset delivery is not configured',
    );
  }
}

function uploadWorkspaceBuffer(buffer, workspaceId, assetStorageKey = workspaceId) {
  ensureWorkspacePrivateDeliveryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream({
      resource_type: 'auto',
      type: 'authenticated',
      folder: `portfolio/workspaces/${assetStorageKey}`,
      public_id: crypto.randomUUID(),
      unique_filename: true,
      use_filename: false,
    }, (error, result) => {
      if (error || !result) {
        return reject(new ApiError(502, 'CLOUDINARY_UPLOAD_FAILED', 'Cloudinary upload failed'));
      }

      return resolve({
        publicId: result.public_id,
        resourceType: result.resource_type,
        format: result.format,
        bytes: result.bytes,
      });
    });

    const source = Readable.from([buffer]);
    source.on('error', () => reject(new ApiError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary upload failed',
    )));
    uploadStream.on('error', () => reject(new ApiError(
      502,
      'CLOUDINARY_UPLOAD_FAILED',
      'Cloudinary upload failed',
    )));
    source.pipe(uploadStream);
  });
}

function workspaceAssetUrl(asset) {
  ensureWorkspacePrivateDeliveryConfigured();
  return cloudinary.url(asset.publicId, {
    secure: true,
    resource_type: asset.resourceType,
    type: 'authenticated',
    sign_url: true,
    auth_token: {
      key: env.cloudinaryAuthTokenKey,
      duration: 300,
    },
  });
}

async function destroyWorkspaceAsset(
  publicId,
  resourceType,
  workspaceId,
  assetStorageKey = workspaceId,
) {
  ensureWorkspacePrivateDeliveryConfigured();
  const allowedPrefixes = [
    `portfolio/workspaces/${workspaceId}/`,
    `portfolio/workspaces/${assetStorageKey}/`,
  ];
  if (!allowedPrefixes.some((prefix) => publicId.startsWith(prefix))) {
    throw new ApiError(404, 'ASSET_NOT_FOUND', 'Workspace asset not found');
  }

  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
    });
  } catch (_error) {
    throw new ApiError(502, 'CLOUDINARY_DELETE_FAILED', 'Cloudinary asset deletion failed');
  }
}

async function destroyAsset(publicId, resourceType) {
  ensureConfigured();

  if (typeof publicId !== 'string' || !publicId.startsWith('portfolio/')) {
    throw new ApiError(400, 'INVALID_ASSET_ID', 'Asset publicId must start with portfolio/');
  }

  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (_error) {
    throw new ApiError(502, 'CLOUDINARY_DELETE_FAILED', 'Cloudinary asset deletion failed');
  }
}

module.exports = {
  destroyAsset,
  destroyWorkspaceAsset,
  isConfigured,
  isWorkspacePrivateDeliveryConfigured,
  uploadBuffer,
  uploadWorkspaceBuffer,
  workspaceAssetUrl,
};
