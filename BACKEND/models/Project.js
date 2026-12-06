const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const projectTitleSchema = new mongoose.Schema({
  en: { type: String, required: true },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const assetSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  resourceType: { type: String, enum: ['image', 'raw', 'video'], required: true },
  format: { type: String, required: true },
  bytes: { type: Number, min: 0, required: true },
  alt: { type: String, default: '' },
  width: { type: Number, min: 0 },
  height: { type: Number, min: 0 },
}, { _id: false });

const challengeSchema = new mongoose.Schema({
  challenge: { type: localizedTextSchema, required: true },
  solution: { type: localizedTextSchema, required: true },
}, { _id: false });

const projectSchema = new mongoose.Schema({
  title: { type: projectTitleSchema, required: true },
  slug: {
    type: String,
    required: true,
    unique: true,
    immutable: true,
    lowercase: true,
    trim: true,
  },
  shortDescription: { type: localizedTextSchema, default: undefined },
  description: { type: localizedTextSchema, default: undefined },
  category: { type: String, required: true, trim: true },
  techStack: { type: [String], default: [] },
  features: { type: [localizedTextSchema], default: [] },
  challenges: { type: [challengeSchema], default: [] },
  architecture: { type: localizedTextSchema, default: undefined },
  caseStudy: { type: localizedTextSchema, default: undefined },
  screenshots: {
    type: [assetSchema],
    default: [],
    validate: {
      validator: (screenshots) => screenshots.length <= 8,
      message: 'A project can have at most 8 screenshots',
    },
  },
  architectureImage: { type: assetSchema, default: null },
  githubUrl: { type: String, default: '' },
  liveUrl: { type: String, default: '' },
  status: {
    type: String,
    enum: ['completed', 'in-progress'],
    required: true,
  },
  startDate: { type: Date, default: null },
  endDate: { type: Date, default: null },
  isFeatured: { type: Boolean, default: false },
  isVisible: { type: Boolean, default: true },
  publicationStatus: {
    type: String,
    enum: ['draft', 'published'],
    default: 'published',
  },
  publishedAt: { type: Date, default: null },
  seo: {
    title: { type: localizedTextSchema, default: undefined },
    description: { type: localizedTextSchema, default: undefined },
    socialImageUrl: { type: String, default: '' },
  },
  order: { type: Number, min: 0, default: 0 },
}, {
  timestamps: true,
});

projectSchema.index({ isVisible: 1, order: 1 });
projectSchema.index({ isVisible: 1, slug: 1 });
projectSchema.index({ 'title.en': 1 });
projectSchema.pre('validate', function validatePublication() {
  if (this.publicationStatus === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  if (this.publicationStatus === 'draft') {
    this.publishedAt = null;
  }
});

module.exports = mongoose.models.Project || mongoose.model('Project', projectSchema);
