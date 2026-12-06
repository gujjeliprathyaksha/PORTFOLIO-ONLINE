const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');

function sanitizeContent(data, {
  localizedFields = [],
  textFields = [],
  textArrayFields = [],
  localizedArrayFields = [],
  localizedFieldLimits = {},
  assetFields = [],
}) {
  const sanitized = { ...data };

  for (const field of localizedFields) {
    if (sanitized[field]) {
      sanitized[field] = sanitizeLocalizedText(
        sanitized[field],
        localizedFieldLimits[field] || 5000,
      );
    }
  }
  for (const field of textFields) {
    if (sanitized[field] !== undefined) {
      sanitized[field] = sanitizeText(sanitized[field]);
    }
    for (const field of textArrayFields) {
      if (sanitized[field]) {
        sanitized[field] = sanitized[field].map((item) => sanitizeText(item));
      }
    }
  }
  for (const field of localizedArrayFields) {
    if (sanitized[field]) {
      sanitized[field] = sanitized[field].map((item) => sanitizeLocalizedText(item));
    }
  }
  for (const field of assetFields) {
    if (sanitized[field] && sanitized[field].alt !== undefined) {
      sanitized[field] = {
        ...sanitized[field],
        alt: sanitizeText(sanitized[field].alt, 300),
      };
    }
  }

  return sanitized;
}

module.exports = sanitizeContent;
