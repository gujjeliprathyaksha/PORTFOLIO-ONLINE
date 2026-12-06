const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { validateFileSignature } = require('../utils/fileSignature');
const cloudinaryService = require('../services/cloudinaryService');

async function uploadAsset(req, res) {
  const { file } = req;
  const { folder } = req.body;

  if (!file) {
    throw new ApiError(400, 'FILE_REQUIRED', 'A file is required');
  }

  const signature = validateFileSignature(file.buffer, file.mimetype);
  if (!signature) {
    throw new ApiError(415, 'UNSUPPORTED_FILE_TYPE', 'The file content does not match a supported type');
  }

  if (signature.mimeType.startsWith('image/') && file.size > 5 * 1024 * 1024) {
    throw new ApiError(413, 'FILE_TOO_LARGE', 'Images must not exceed 5 MB');
  }

  const asset = await cloudinaryService.uploadBuffer(file.buffer, folder);
  return sendSuccess(res, asset, 201);
}

async function deleteAsset(req, res) {
  const { publicId, resourceType } = req.body;
  await cloudinaryService.destroyAsset(publicId, resourceType);
  return sendSuccess(res, { deleted: true });
}

module.exports = { deleteAsset, uploadAsset };
