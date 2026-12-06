const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');

function beforeSave(data) {
  const sanitized = { ...data };
  if (sanitized.name !== undefined) {
    sanitized.name = sanitizeText(sanitized.name, 150);
  }
  if (sanitized.company !== undefined) {
    sanitized.company = sanitizeText(sanitized.company, 200);
  }
  if (sanitized.role) {
    sanitized.role = sanitizeLocalizedText(sanitized.role, 500);
  }
  if (sanitized.quote) {
    sanitized.quote = sanitizeLocalizedText(sanitized.quote, 5000);
  }
  return sanitized;
}

module.exports = { beforeSave };
