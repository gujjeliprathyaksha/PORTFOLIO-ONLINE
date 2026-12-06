const sanitizeContent = require('./contentSanitization');

function beforeSave(data) {
  return sanitizeContent(data, {
    localizedFields: ['course', 'description'],
    textFields: ['institution', 'boardOrUniversity', 'department', 'grade'],
    localizedArrayFields: ['achievements'],
  });
}

module.exports = { beforeSave };
