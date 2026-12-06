const mongoose = require('mongoose');

const githubConnectionSchema = new mongoose.Schema({
  singletonKey: {
    type: String,
    required: true,
    unique: true,
    immutable: true,
    default: 'github',
  },
  username: { type: String, trim: true, lowercase: true, default: '' },
  status: {
    type: String,
    enum: ['not_configured', 'connected', 'syncing', 'failed', 'rate_limited'],
    default: 'not_configured',
  },
  lastSyncAt: { type: Date, default: null },
  lastError: { type: String, default: '' },
  rateLimitRemaining: { type: Number, min: 0, default: null },
  rateLimitResetAt: { type: Date, default: null },
  selectedRepositories: { type: [String], default: [] },
}, { timestamps: true });

module.exports = mongoose.models.GithubConnection
  || mongoose.model('GithubConnection', githubConnectionSchema);
