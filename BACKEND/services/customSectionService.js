const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');

function beforeSave(data) {
  const sanitized = { ...data };
  if (sanitized.key !== undefined) {
    sanitized.key = sanitizeText(sanitized.key, 100).toLowerCase();
  }
  if (sanitized.title) {
    sanitized.title = sanitizeLocalizedText(sanitized.title, 200);
  }
  if (sanitized.content) {
    sanitized.content = sanitizeLocalizedText(sanitized.content, 10000);
  }
  return sanitized;
}

module.exports = { beforeSave };
