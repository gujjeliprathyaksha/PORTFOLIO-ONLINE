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
}, { _id: false });

const blogSchema = new mongoose.Schema({
  title: { type: localizedTextSchema, required: true },
  slug: {
    type: String,
    required: true,
    unique: true,
    immutable: true,
    lowercase: true,
    trim: true,
  },
  excerpt: { type: localizedTextSchema, default: undefined },
  content: { type: localizedTextSchema, required: true },
  coverImage: { type: assetSchema, default: null },
  category: { type: String, required: true, trim: true },
  tags: { type: [String], default: [] },
  status: { type: String, enum: ['draft', 'published'], default: 'draft', required: true },
  publishedAt: { type: Date, default: null },
  readingTime: { type: Number, min: 1, default: 1 },
  seo: {
    title: { type: localizedTextSchema, default: undefined },
    description: { type: localizedTextSchema, default: undefined },
    socialImageUrl: { type: String, default: '' },
  },
}, { timestamps: true });

blogSchema.pre('save', function preparePublishedBlog() {
  const englishContent = (this.content && this.content.en) || '';
  const words = englishContent.trim()
    ? englishContent.trim().split(/\s+/).filter(Boolean).length
    : 0;
  this.readingTime = Math.max(1, Math.ceil(words / 200));

  if (this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

blogSchema.index({ status: 1, publishedAt: -1 });
blogSchema.index({ status: 1, category: 1, publishedAt: -1 });
blogSchema.index({ tags: 1 });
blogSchema.index({ 'title.en': 1 });

module.exports = mongoose.models.Blog || mongoose.model('Blog', blogSchema);
