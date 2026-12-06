const mongoose = require('mongoose');

const localizedTextSchema = new mongoose.Schema({
  en: { type: String, default: undefined },
  te: { type: String, default: undefined },
  hi: { type: String, default: undefined },
}, { _id: false });

const experienceSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['internship', 'training', 'work', 'freelance'],
    required: true,
  },
  organization: { type: String, required: true, trim: true },
  role: { type: localizedTextSchema, required: true },
  location: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  isCurrent: { type: Boolean, default: false },
  responsibilities: { type: [localizedTextSchema], default: [] },
  technologies: { type: [String], default: [] },
  order: { type: Number, min: 0, default: 0 },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

experienceSchema.pre('validate', function validateExperience() {
  if (this.isCurrent && this.endDate) {
    this.invalidate('endDate', 'endDate must be empty for a current position');
  } else if (!this.isCurrent && !this.endDate) {
    this.invalidate('endDate', 'endDate is required for a non-current position');
  } else if (this.endDate && this.startDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'endDate must be on or after startDate');
  }
});

experienceSchema.index({ isVisible: 1, isCurrent: -1, startDate: -1 });
experienceSchema.index({ type: 1, isVisible: 1 });

module.exports = mongoose.models.Experience || mongoose.model('Experience', experienceSchema);
