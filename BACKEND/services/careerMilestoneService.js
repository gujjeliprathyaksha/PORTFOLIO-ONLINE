const sanitizeContent = require('./contentSanitization');
const ApiError = require('../utils/ApiError');

function beforeSave(data) {
  if (data.timezone) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: data.timezone });
    } catch (_error) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Timezone must be a valid IANA timezone');
    }
  }
  return sanitizeContent(data, {
    localizedFields: ['title', 'description'],
  });
}

module.exports = { beforeSave };
