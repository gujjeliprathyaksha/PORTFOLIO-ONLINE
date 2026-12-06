const sanitizeContent = require('./contentSanitization');

function beforeSave(data) {
  return sanitizeContent(data, {
    localizedFields: ['title', 'description'],
    textFields: ['organization'],
    assetFields: ['image'],
  });
}

module.exports = { beforeSave };
