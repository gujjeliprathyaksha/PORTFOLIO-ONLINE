const sanitizeContent = require('./contentSanitization');

function beforeSave(data) {
  return sanitizeContent(data, {
    localizedFields: ['role'],
    textFields: ['organization', 'location'],
    localizedArrayFields: ['responsibilities'],
    textArrayFields: ['technologies'],
  });
}

module.exports = { beforeSave };
