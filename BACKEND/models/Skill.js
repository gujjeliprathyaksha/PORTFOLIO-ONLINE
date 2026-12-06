const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    enum: ['frontend', 'backend', 'database', 'programming', 'tools', 'soft'],
    required: true,
  },
  level: {
    type: Number,
    min: 0,
    max: 100,
    required: true,
  },
  levelLabel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    required: true,
  },
  status: {
    type: String,
    enum: ['using', 'learning', 'mastered'],
    required: true,
  },
  icon: {
    type: String,
    default: '',
  },
  order: {
    type: Number,
    min: 0,
    default: 0,
  },
  isVisible: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

skillSchema.index({ isVisible: 1, order: 1 });

module.exports = mongoose.models.Skill || mongoose.model('Skill', skillSchema);
