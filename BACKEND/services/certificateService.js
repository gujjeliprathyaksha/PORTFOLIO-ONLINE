const sanitizeContent = require('./contentSanitization');

function beforeSave(data) {
  return sanitizeContent(data, {
    localizedFields: ['title'],
    textFields: ['issuer', 'credentialId', 'category'],
    assetFields: ['image', 'file'],
  });
}

module.exports = { beforeSave };
