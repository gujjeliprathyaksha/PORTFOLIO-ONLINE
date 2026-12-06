const sanitizeContent = require('./contentSanitization');

function beforeSave(data) {
  return sanitizeContent(data, {
    localizedFields: ['title', 'description'],
  });
}

module.exports = { beforeSave };
