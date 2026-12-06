const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  resourceType: { type: String, enum: ['image', 'raw'], required: true },
  format: { type: String, required: true, lowercase: true },
  bytes: { type: Number, min: 0, required: true },
  alt: { type: String, default: '' },
}, { _id: false });

const resumeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  versionLabel: { type: String, required: true, trim: true },
  locale: { type: String, enum: ['en', 'te', 'hi'], default: 'en' },
  targetRole: { type: String, trim: true, default: '' },
  source: { type: String, enum: ['uploaded', 'generated'], default: 'uploaded' },
  parseStatus: {
    type: String,
    enum: ['not_requested', 'pending', 'completed', 'unsupported', 'failed'],
    default: 'not_requested',
  },
  parsedText: { type: String, default: '', select: false },
  file: { type: assetSchema, required: true },
  isActive: { type: Boolean, default: false },
  notes: { type: String, default: '' },
}, {
  timestamps: true,
  toJSON: {
    transform(_doc, ret) {
      delete ret.parsedText;
      return ret;
    },
  },
});

resumeSchema.index(
  { isActive: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);

module.exports = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
