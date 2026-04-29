const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Artifact = require('../models/Artifact');
const { runTask } = require('../services/taskWorker');

const VALID_TYPES = ['quiz', 'flashcards', 'ppt', 'audio', 'mindmap', 'report', 'infographic', 'table', 'video'];

// Start generation task
router.post('/generate/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { notebook_id } = req.body;
    if (!VALID_TYPES.includes(type)) return res.status(400).json({ error: `Invalid type. Use: ${VALID_TYPES.join(', ')}` });
    if (!notebook_id) return res.status(400).json({ error: 'notebook_id is required' });

    const task = await Task.create({ type, notebook_id, status: 'pending', created_at: new Date() });
    setImmediate(() => runTask(task._id, type, notebook_id));
    res.status(202).json({ task_id: task._id, status: 'pending', message: `${type} generation started` });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Poll task status
router.get('/task/:id/status', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ id: task._id, type: task.type, status: task.status, result_id: task.result_id, error: task.error, created_at: task.created_at });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get task result
router.get('/task/:id/result', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (task.status !== 'completed') return res.status(400).json({ error: `Task is ${task.status}`, status: task.status });
    const artifact = await Artifact.findById(task.result_id);
    if (!artifact) return res.status(404).json({ error: 'Artifact not found' });
    res.json(artifact);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// List artifacts for notebook
router.get('/artifacts/:notebook_id', async (req, res) => {
  try {
    const artifacts = await Artifact.find({ notebook_id: req.params.notebook_id }).sort({ created_at: -1 });
    res.json(artifacts);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
