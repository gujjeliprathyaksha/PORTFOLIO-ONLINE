const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const educationSchema = new mongoose.Schema({
  level: {
    type: String,
    enum: ['school', 'intermediate', 'graduation', 'postgraduation', 'other'],
    required: true,
  },
  institution: { type: String, required: true, trim: true },
  boardOrUniversity: { type: String, default: '' },
  course: { type: localizedTextSchema, default: undefined },
  department: { type: String, default: '' },
  startYear: { type: Number, min: 1900, max: 2200, required: true },
  endYear: {
    type: Number,
    min: 1900,
    max: 2200,
    default: null,
    validate: {
      validator(value) {
        return value === null || value === undefined || value >= this.startYear;
      },
      message: 'endYear must be greater than or equal to startYear',
    },
  },
  grade: { type: String, default: '' },
  gradeType: { type: String, enum: ['cgpa', 'percentage', 'grade'], default: undefined },
  achievements: { type: [localizedTextSchema], default: [] },
  description: { type: localizedTextSchema, default: undefined },
  order: { type: Number, min: 0, default: 0 },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

educationSchema.index({ isVisible: 1, order: 1, startYear: -1 });

module.exports = mongoose.models.Education || mongoose.model('Education', educationSchema);
