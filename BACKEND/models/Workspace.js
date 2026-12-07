const mongoose = require('mongoose');

const workspaceSchema = new mongoose.Schema({
  _id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  publicSlug: {
    type: String,
    lowercase: true,
    trim: true,
    minlength: 3,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    maxlength: 50,
  },
  assetStorageKey: {
    type: String,
    select: false,
  },
  isPublished: {
    type: Boolean,
    default: false,
  },
  publishedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

workspaceSchema.index({ publicSlug: 1 }, { unique: true, sparse: true });

module.exports = mongoose.models.Workspace
  || mongoose.model('Workspace', workspaceSchema);
