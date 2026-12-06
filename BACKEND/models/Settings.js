const mongoose = require('mongoose');

const languageTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const settingsSchema = new mongoose.Schema({
  singletonKey: {
    type: String,
    required: true,
    unique: true,
    default: 'site',
    immutable: true,
    select: false,
  },
  siteTitle: {
    type: languageTextSchema,
    default: () => ({ en: 'Portfolio' }),
  },
  defaultLanguage: {
    type: String,
    enum: ['en', 'te', 'hi'],
    default: 'en',
  },
  enabledLanguages: {
    type: [{ type: String, enum: ['en', 'te', 'hi'] }],
    default: ['en'],
  },
  theme: {
    defaultMode: { type: String, enum: ['dark', 'light'], default: 'dark' },
    accentColor: { type: String, default: '#7c3aed' },
    fontFamily: { type: String, enum: ['system', 'serif', 'sans'], default: 'system' },
    radius: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
  },
  publishing: {
    robotsIndex: { type: Boolean, default: true },
    sitemapEnabled: { type: Boolean, default: true },
    discoveryEnabled: { type: Boolean, default: true },
  },
  seo: {
    title: { type: languageTextSchema, default: undefined },
    description: { type: languageTextSchema, default: undefined },
    socialImageUrl: { type: String, default: '' },
  },
  githubUsername: { type: String, default: '' },
  githubSelectedRepos: { type: [String], default: [] },
  features: {
    blog: { type: Boolean, default: false },
    terminal: { type: Boolean, default: false },
    voice: { type: Boolean, default: false },
    github: { type: Boolean, default: false },
    aiAssistant: { type: Boolean, default: false },
  },
  contact: {
    notificationEmail: { type: String, lowercase: true, trim: true, default: '' },
  },
  resume: {
    defaultTemplate: { type: String, default: 'classic' },
    showEmail: { type: Boolean, default: true },
    showPhone: { type: Boolean, default: false },
  },
  aiSettings: {
    assistantName: { type: String, default: 'Assistant' },
    extraInstructions: { type: String, default: '' },
    maxHistory: { type: Number, min: 1, max: 100, default: 6 },
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
