const mongoose = require('mongoose');

const contentReportSchema = new mongoose.Schema({
  workspaceId: { type: String, required: true, default: 'single-owner', index: true },
  targetType: {
    type: String,
    enum: ['profile', 'project', 'blog', 'service', 'custom-section'],
    required: true,
  },
  targetSlug: { type: String, trim: true, default: '' },
  targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
  reason: {
    type: String,
    enum: ['spam', 'harassment', 'misleading', 'copyright', 'privacy', 'other'],
    required: true,
  },
  details: { type: String, trim: true, maxlength: 2000, default: '' },
  status: {
    type: String,
    enum: ['open', 'reviewed', 'dismissed', 'actioned'],
    default: 'open',
  },
}, { timestamps: true });

contentReportSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.models.ContentReport
  || mongoose.model('ContentReport', contentReportSchema);
