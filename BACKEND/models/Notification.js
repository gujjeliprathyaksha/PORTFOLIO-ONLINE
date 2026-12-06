const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, default: 'single-owner', index: true },
  type: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  body: { type: String, required: true },
  link: { type: String, required: true },
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  isRead: { type: Boolean, default: false },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

notificationSchema.index({ isRead: 1, createdAt: -1 });

module.exports = mongoose.models.Notification
  || mongoose.model('Notification', notificationSchema);
