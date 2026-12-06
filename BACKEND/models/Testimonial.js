const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const assetSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  resourceType: { type: String, enum: ['image'], required: true },
  format: { type: String, required: true },
  bytes: { type: Number, min: 0, required: true },
  alt: { type: String, default: '' },
}, { _id: false });

const testimonialSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  role: { type: localizedTextSchema, default: undefined },
  company: { type: String, trim: true, default: '' },
  quote: { type: localizedTextSchema, required: true },
  avatar: { type: assetSchema, default: null },
  rating: { type: Number, min: 1, max: 5, default: null },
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

testimonialSchema.pre('validate', function validatePublishState() {
  if (this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  if (this.status === 'draft') {
    this.publishedAt = null;
  }
});

testimonialSchema.index({ status: 1, isVisible: 1, order: 1, publishedAt: -1 });

module.exports = mongoose.models.Testimonial
  || mongoose.model('Testimonial', testimonialSchema);
