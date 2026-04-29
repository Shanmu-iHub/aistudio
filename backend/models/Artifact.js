const mongoose = require('mongoose');
const artifactSchema = new mongoose.Schema({
  notebook_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Notebook', required: true },
  type: {
    type: String,
    enum: ['quiz', 'flashcards', 'ppt', 'audio', 'mindmap', 'report', 'infographic', 'table', 'video'],
    required: true
  },
  file_url: { type: String, default: '' },
  content_json: { type: mongoose.Schema.Types.Mixed, default: null },
  created_at: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Artifact', artifactSchema);
