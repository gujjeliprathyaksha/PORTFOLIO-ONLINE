const ApiError = require('../utils/ApiError');
const { sanitizeText } = require('../utils/sanitizeText');

async function beforeSave(data) {
  const sanitized = { ...data };
  if (typeof sanitized.title === 'string') {
    sanitized.title = sanitizeText(sanitized.title, 150).trim();
    if (!sanitized.title) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Knowledge title must contain plain text');
    }
  }
  if (typeof sanitized.content === 'string') {
    sanitized.content = sanitizeText(sanitized.content, 2000).trim();
    if (!sanitized.content) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Knowledge content must contain plain text');
    }
  }
  return sanitized;
}

module.exports = { beforeSave };
