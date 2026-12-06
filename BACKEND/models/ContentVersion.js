const mongoose = require('mongoose');

const contentVersionSchema = new mongoose.Schema({
  model: {
    type: String,
    required: true,
  },
  docId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  version: {
    type: Number,
    min: 1,
    required: true,
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true,
  },
  changeNote: {
    type: String,
    default: '',
    maxlength: 500,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
});

contentVersionSchema.index({ model: 1, docId: 1, version: 1 }, { unique: true });
contentVersionSchema.index({ model: 1, docId: 1, createdAt: -1 });

module.exports = mongoose.models.ContentVersion
  || mongoose.model('ContentVersion', contentVersionSchema);
