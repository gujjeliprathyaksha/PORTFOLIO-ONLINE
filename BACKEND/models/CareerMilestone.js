const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const careerMilestoneSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'course_completed',
      'currently_learning',
      'goal_completed',
      'upcoming_goal',
      'milestone',
    ],
    required: true,
  },
  title: { type: localizedTextSchema, required: true },
  description: { type: localizedTextSchema, default: undefined },
  progress: { type: Number, min: 0, max: 100, default: undefined },
  date: { type: Date, required: true },
  targetDate: { type: Date, default: null },
  timezone: { type: String, default: 'UTC' },
  order: { type: Number, min: 0, default: 0 },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

careerMilestoneSchema.pre('validate', function validateCareerMilestone() {
  if (this.type === 'currently_learning' && this.progress == null) {
    this.invalidate('progress', 'progress is required for currently_learning milestones');
  }
  if (this.type === 'upcoming_goal' && !this.targetDate) {
    this.invalidate('targetDate', 'targetDate is required for upcoming_goal milestones');
  }
  if (this.targetDate && this.date && this.targetDate < this.date) {
    this.invalidate('targetDate', 'targetDate must be on or after date');
  }
});

careerMilestoneSchema.index({ isVisible: 1, type: 1, order: 1 });

module.exports = mongoose.models.CareerMilestone
  || mongoose.model('CareerMilestone', careerMilestoneSchema);
