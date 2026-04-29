const mongoose = require('mongoose');
const sourceSchema = new mongoose.Schema({
  notebook_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Notebook', required: true },
  type: { type: String, enum: ['pdf', 'url', 'youtube', 'text'], required: true },
  title: { type: String, default: '' },
  content: { type: String, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  file_path: { type: String, default: '' },
  created_at: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Source', sourceSchema);
