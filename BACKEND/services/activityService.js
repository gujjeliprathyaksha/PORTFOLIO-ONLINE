const ActivityLog = require('../models/ActivityLog');

function log({ actor = null, action, entityType = 'admin', entityId = null, meta = {}, req }) {
  return ActivityLog.create({
    actor,
    action,
    entityType,
    entityId,
    meta,
    ip: req ? req.ip : null,
    userAgent: req ? req.get('user-agent') || null : null,
  });
}

module.exports = { log };
