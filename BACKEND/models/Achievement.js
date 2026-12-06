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
  format: { type: String, required: true, lowercase: true },
  bytes: { type: Number, min: 0, required: true },
  alt: { type: String, default: '' },
  width: { type: Number, min: 0 },
  height: { type: Number, min: 0 },
}, { _id: false });

const achievementSchema = new mongoose.Schema({
  title: { type: localizedTextSchema, required: true },
  type: {
    type: String,
    enum: ['hackathon', 'training', 'award', 'competition', 'milestone'],
    required: true,
  },
  date: { type: Date, required: true },
  organization: { type: String, default: '' },
  description: { type: localizedTextSchema, default: undefined },
  image: { type: assetSchema, default: null },
  order: { type: Number, min: 0, default: 0 },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

achievementSchema.index({ isVisible: 1, date: -1 });
achievementSchema.index({ type: 1, isVisible: 1 });

module.exports = mongoose.models.Achievement || mongoose.model('Achievement', achievementSchema);
