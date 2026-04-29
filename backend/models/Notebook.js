const mongoose = require('mongoose');
const notebookSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  summary: { type: String, default: '' },
  sources: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Source' }],
  created_at: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Notebook', notebookSchema);
