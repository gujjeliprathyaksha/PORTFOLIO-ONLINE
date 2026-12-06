const mongoose = require('mongoose');
const slugify = require('slugify');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const serviceSchema = new mongoose.Schema({
  title: { type: localizedTextSchema, required: true },
  slug: {
    type: String,
    required: true,
    unique: true,
    immutable: true,
    lowercase: true,
    trim: true,
  },
  summary: { type: localizedTextSchema, default: undefined },
  description: { type: localizedTextSchema, default: undefined },
  icon: { type: String, default: '' },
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

serviceSchema.pre('validate', function validateSlugAndPublishState() {
  if (!this.slug && this.title && this.title.en) {
    this.slug = slugify(this.title.en, { lower: true, strict: true, trim: true });
  }
  if (this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  if (this.status === 'draft') {
    this.publishedAt = null;
  }
});

serviceSchema.index({ status: 1, isVisible: 1, order: 1 });

module.exports = mongoose.models.Service || mongoose.model('Service', serviceSchema);
