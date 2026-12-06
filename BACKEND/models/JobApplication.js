const mongoose = require('mongoose');

const validStatusTransitions = Object.freeze({
  saved: ['applied', 'discarded'],
  applied: ['interview', 'rejected', 'offer', 'withdrawn'],
  interview: ['offer', 'rejected', 'withdrawn'],
  offer: ['accepted', 'declined'],
  rejected: [],
  withdrawn: [],
  accepted: [],
  declined: [],
  discarded: [],
});

const jobApplicationSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  location: { type: String, trim: true, default: '' },
  jobUrl: { type: String, trim: true, default: '' },
  jobDescription: { type: String, default: '', select: false },
  status: {
    type: String,
    enum: Object.keys(validStatusTransitions),
    default: 'saved',
  },
  appliedAt: { type: Date, default: null },
  interviewAt: { type: Date, default: null },
  timezone: { type: String, default: 'UTC' },
  notes: { type: String, default: '' },
  salaryRange: { type: String, trim: true, default: '' },
  resumeVersion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    default: null,
  },
  lastStatusAt: { type: Date, default: null },
}, { timestamps: true });

jobApplicationSchema.pre('validate', function validateApplication() {
  if (this.status === 'applied' && !this.appliedAt) {
    this.appliedAt = new Date();
  }
  if (this.status !== 'interview' && this.interviewAt) {
    this.invalidate('interviewAt', 'interviewAt is allowed only while status is interview');
  }
});

jobApplicationSchema.index({ status: 1, updatedAt: -1 });
jobApplicationSchema.index({ company: 1, role: 1 });

module.exports = {
  JobApplication: mongoose.models.JobApplication
    || mongoose.model('JobApplication', jobApplicationSchema),
  validStatusTransitions,
};
