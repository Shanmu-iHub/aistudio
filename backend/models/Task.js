const mongoose = require('mongoose');
const taskSchema = new mongoose.Schema({
  type: { type: String, required: true },
  notebook_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Notebook' },
  status: { type: String, enum: ['pending', 'running', 'completed', 'failed'], default: 'pending' },
  result_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Artifact', default: null },
  error: { type: String, default: null },
  created_at: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Task', taskSchema);
