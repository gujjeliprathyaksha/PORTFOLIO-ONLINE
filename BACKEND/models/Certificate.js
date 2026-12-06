const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const assetSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  resourceType: { type: String, enum: ['image', 'raw'], required: true },
  format: { type: String, required: true, lowercase: true },
  bytes: { type: Number, min: 0, required: true },
  alt: { type: String, default: '' },
  width: { type: Number, min: 0 },
  height: { type: Number, min: 0 },
}, { _id: false });

const certificateSchema = new mongoose.Schema({
  title: { type: localizedTextSchema, required: true },
  issuer: { type: String, required: true, trim: true },
  issueDate: { type: Date, required: true },
  expiryDate: {
    type: Date,
    default: null,
    validate: {
      validator(value) {
        return value === null || value === undefined || value >= this.issueDate;
      },
      message: 'expiryDate must be on or after issueDate',
    },
  },
  credentialId: { type: String, default: '' },
  verificationUrl: { type: String, default: '' },
  image: { type: assetSchema, default: null },
  file: { type: assetSchema, default: null },
  category: { type: String, default: '' },
  order: { type: Number, min: 0, default: 0 },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

certificateSchema.index({ isVisible: 1, order: 1 });
certificateSchema.index({ 'title.en': 1, issuer: 1 });

module.exports = mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema);
