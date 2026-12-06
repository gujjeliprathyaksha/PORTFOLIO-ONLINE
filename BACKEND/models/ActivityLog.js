const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, default: 'single-owner', index: true },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null,
  },
  action: {
    type: String,
    required: true,
  },
  entityType: {
    type: String,
    required: true,
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  meta: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  ip: {
    type: String,
    default: null,
  },
  userAgent: {
    type: String,
    default: null,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ actor: 1 });

module.exports = mongoose.models.ActivityLog
  || mongoose.model('ActivityLog', activityLogSchema);
