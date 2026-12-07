const mongoose = require('mongoose');

const connectedAccountSchema = new mongoose.Schema({
  platform: {
    type: String,
    enum: [
      'github',
      'linkedin',
      'instagram',
      'facebook',
      'x',
      'youtube',
      'behance',
      'dribbble',
      'medium',
      'stack_overflow',
      'leetcode',
      'hackerrank',
      'codechef',
      'personal_website',
      'other',
    ],
    required: true,
  },
  platformName: { type: String, trim: true, default: '' },
  username: { type: String, trim: true, default: '' },
  profileUrl: { type: String, required: true },
  profileImageUrl: { type: String, default: '' },
  connectionMethod: {
    type: String,
    enum: ['manual'],
    default: 'manual',
  },
  connectionStatus: {
    type: String,
    enum: ['unverified'],
    default: 'unverified',
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'hidden', 'dashboard'],
    default: 'private',
  },
  isFeatured: { type: Boolean, default: false },
  order: { type: Number, min: 0, default: 0 },
  lastSyncedAt: { type: Date, default: null },
}, { timestamps: true });

connectedAccountSchema.index({ visibility: 1, isFeatured: -1, order: 1 });
connectedAccountSchema.index({ platform: 1, order: 1 });

module.exports = mongoose.models.ConnectedAccount
  || mongoose.model('ConnectedAccount', connectedAccountSchema);
