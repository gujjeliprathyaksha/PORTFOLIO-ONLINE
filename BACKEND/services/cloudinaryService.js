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

module.exports = { destroyAsset, isConfigured, uploadBuffer };
