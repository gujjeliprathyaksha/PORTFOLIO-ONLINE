const ApiError = require('../utils/ApiError');
const { sanitizeText } = require('../utils/sanitizeText');

function beforeSave(data) {
  const sanitized = { ...data };
  for (const field of ['title', 'versionLabel', 'notes']) {
    if (sanitized[field] !== undefined) {
      sanitized[field] = sanitizeText(sanitized[field]);
    }
  }
  if (sanitized.file && sanitized.file.alt !== undefined) {
    sanitized.file = {
      ...sanitized.file,
      alt: sanitizeText(sanitized.file.alt, 300),
    };
  }
  return sanitized;
}

function beforeDelete(resume) {
  if (resume.isActive) {
    throw new ApiError(409, 'CONFLICT', 'The active resume cannot be deleted');
  }
}

module.exports = { beforeDelete, beforeSave };
