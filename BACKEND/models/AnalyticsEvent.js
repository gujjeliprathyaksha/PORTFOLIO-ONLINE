const mongoose = require('mongoose');

const eventTypes = [
  'page_view',
  'project_view',
  'blog_view',
  'resume_download',
  'github_click',
  'linkedin_click',
  'contact_submit',
  'ai_chat',
];

const analyticsEventSchema = new mongoose.Schema({
  type: { type: String, enum: eventTypes, required: true },
  target: { type: String, maxlength: 120, default: '' },
  section: { type: String, maxlength: 120, default: '' },
  referrerHost: { type: String, maxlength: 253, default: '' },
  day: {
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  },
  createdAt: { type: Date, default: Date.now, required: true },
}, {
  versionKey: false,
});

analyticsEventSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 400 * 24 * 60 * 60 },
);
analyticsEventSchema.index({ type: 1, createdAt: -1 });
analyticsEventSchema.index({ day: 1, type: 1 });

analyticsEventSchema.statics.eventTypes = eventTypes;

module.exports = mongoose.models.AnalyticsEvent
  || mongoose.model('AnalyticsEvent', analyticsEventSchema);
