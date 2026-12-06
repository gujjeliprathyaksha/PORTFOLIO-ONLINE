const mongoose = require('mongoose');

const replySchema = new mongoose.Schema({
  body: { type: String, required: true },
  sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
  sentAt: { type: Date, default: Date.now, required: true },
}, { _id: false });

const messageSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['contact', 'recruiter', 'collaboration'],
    required: true,
  },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  subject: { type: String, required: true, trim: true },
  message: { type: String, required: true },
  company: { type: String, default: '' },
  status: {
    type: String,
    enum: ['new', 'read', 'replied', 'archived'],
    default: 'new',
    required: true,
  },
  replies: { type: [replySchema], default: [] },
}, { timestamps: true });

messageSchema.index({ createdAt: -1 });
messageSchema.index({ type: 1, status: 1, createdAt: -1 });
messageSchema.index({ email: 1 });

module.exports = mongoose.models.Message || mongoose.model('Message', messageSchema);
