const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const customSectionSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    immutable: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/,
  },
  title: { type: localizedTextSchema, required: true },
  content: { type: localizedTextSchema, required: true },
  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'draft',
    required: true,
  },
  publishedAt: { type: Date, default: null },
  isVisible: { type: Boolean, default: true },
  order: { type: Number, min: 0, default: 0 },
}, { timestamps: true });

customSectionSchema.pre('validate', function validatePublishState() {
  if (this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  if (this.status === 'draft') {
    this.publishedAt = null;
  }
});

customSectionSchema.index({ status: 1, isVisible: 1, order: 1 });

module.exports = mongoose.models.CustomSection
  || mongoose.model('CustomSection', customSectionSchema);
