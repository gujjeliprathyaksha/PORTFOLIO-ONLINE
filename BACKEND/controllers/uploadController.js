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
  if (typeof file.originalname !== 'string'
    || file.originalname.length > 255
    || /[^\u0020-\u007E]/.test(file.originalname)
    || file.originalname.includes('/')
    || file.originalname.includes('\\')
    || Array.from(file.originalname).some((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    })) {
    throw new ApiError(400, 'INVALID_FILE_NAME', 'The uploaded file name is invalid');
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
