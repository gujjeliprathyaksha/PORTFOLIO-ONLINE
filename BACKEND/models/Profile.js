const mongoose = require('mongoose');

const languageTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const assetSchema = new mongoose.Schema({
  url: { type: String, default: '' },
  publicId: { type: String, default: '' },
  resourceType: { type: String, enum: ['image', 'raw', 'video'], default: 'image' },
  alt: { type: String, default: '' },
  width: { type: Number, min: 0 },
  height: { type: Number, min: 0 },
  format: { type: String, default: '' },
  bytes: { type: Number, min: 0 },
}, { _id: false });

const socialLinkSchema = new mongoose.Schema({
  platform: {
    type: String,
    enum: ['github', 'linkedin', 'twitter', 'youtube', 'instagram', 'website', 'other'],
    required: true,
  },
  url: { type: String, required: true },
  label: { type: String, default: '' },
}, { _id: false });

const profileSchema = new mongoose.Schema({
  singletonKey: {
    type: String,
    required: true,
    unique: true,
    default: 'profile',
    immutable: true,
    select: false,
  },
  fullName: { type: String, required: true, trim: true },
  headline: { type: languageTextSchema, default: undefined },
  introduction: { type: languageTextSchema, default: undefined },
  careerObjective: { type: languageTextSchema, default: undefined },
  summary: { type: languageTextSchema, default: undefined },
  location: { type: String, default: '' },
  languagesKnown: { type: [String], default: [] },
  email: { type: String, lowercase: true, trim: true, default: '' },
  phone: { type: String, default: '' },
  showPhone: { type: Boolean, default: false },
  photo: { type: assetSchema, default: null },
  socialLinks: { type: [socialLinkSchema], default: [] },
  isDiscoverable: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  seo: {
    title: { type: languageTextSchema, default: undefined },
    description: { type: languageTextSchema, default: undefined },
    keywords: { type: [String], default: [] },
    ogImage: { type: assetSchema, default: null },
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
