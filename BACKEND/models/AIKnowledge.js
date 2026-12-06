const mongoose = require('mongoose');

const aiKnowledgeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  content: { type: String, required: true, maxlength: 2000 },
  isVisible: { type: Boolean, default: true },
  order: { type: Number, min: 0, default: 0 },
}, { timestamps: true });

aiKnowledgeSchema.index({ isVisible: 1, order: 1 });

module.exports = mongoose.models.AIKnowledge
  || mongoose.model('AIKnowledge', aiKnowledgeSchema);
