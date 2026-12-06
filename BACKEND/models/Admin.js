const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
    select: false,
  },
  role: {
    type: String,
    enum: ['superadmin', 'admin', 'workspace-owner'],
    required: true,
    default: 'admin',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  mustChangePassword: {
    type: Boolean,
    default: false,
  },
  failedLoginAttempts: {
    type: Number,
    default: 0,
  },
  lockUntil: {
    type: Date,
    default: null,
  },
  lastLoginAt: {
    type: Date,
    default: null,
  },
  resetTokenHash: {
    type: String,
    default: null,
    select: false,
  },
  resetTokenExpires: {
    type: Date,
    default: null,
    select: false,
  },
  refreshTokenVersion: {
    type: Number,
    default: 0,
    select: false,
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_doc, ret) {
      delete ret.passwordHash;
      delete ret.resetTokenHash;
      delete ret.resetTokenExpires;
      delete ret.failedLoginAttempts;
      delete ret.lockUntil;
      delete ret.refreshTokenVersion;
      return ret;
    },
  },
});

module.exports = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
