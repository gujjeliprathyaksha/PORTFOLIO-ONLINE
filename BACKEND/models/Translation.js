const mongoose = require('mongoose');

const translationSchema = new mongoose.Schema({
  lang: {
    type: String,
    enum: ['en', 'te', 'hi'],
    required: true,
    unique: true,
  },
  entries: {
    type: mongoose.Schema.Types.Mixed,
    default: () => ({}),
  },
}, {
  timestamps: true,
});

module.exports = mongoose.models.Translation
  || mongoose.model('Translation', translationSchema);
