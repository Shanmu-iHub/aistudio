const express = require('express');
const router = express.Router();
const Notebook = require('../models/Notebook');
const Source = require('../models/Source');
const pythonAI = require('../services/pythonAI');

// Create notebook
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const notebook = await Notebook.create({ name, description, created_at: new Date() });
    res.status(201).json(notebook);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// List all notebooks
router.get('/', async (req, res) => {
  try {
    const notebooks = await Notebook.find().sort({ created_at: -1 }).lean();
    for (const nb of notebooks) {
      nb.source_count = await Source.countDocuments({ notebook_id: nb._id });
    }
    res.json(notebooks);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get one notebook
router.get('/:id', async (req, res) => {
  try {
    const notebook = await Notebook.findById(req.params.id).lean();
    if (!notebook) return res.status(404).json({ error: 'Notebook not found' });
    notebook.sources = await Source.find({ notebook_id: req.params.id }).lean();
    res.json(notebook);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Update notebook
router.put('/:id', async (req, res) => {
  try {
    const { name, description } = req.body;
    const notebook = await Notebook.findByIdAndUpdate(req.params.id, { name, description }, { new: true });
    if (!notebook) return res.status(404).json({ error: 'Notebook not found' });
    res.json(notebook);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete notebook
router.delete('/:id', async (req, res) => {
  try {
    await Notebook.findByIdAndDelete(req.params.id);
    await Source.deleteMany({ notebook_id: req.params.id });
    res.json({ message: 'Notebook deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Generate summary
router.get('/:id/summary', async (req, res) => {
  try {
    const notebook = await Notebook.findById(req.params.id);
    if (!notebook) return res.status(404).json({ error: 'Notebook not found' });
    const sources = await Source.find({ notebook_id: req.params.id });
    const content = sources.map(s => s.content).filter(Boolean).join('\n\n');
    if (!content.trim()) return res.json({ summary: 'No content to summarize. Add sources first.' });
    const result = await pythonAI.generateSummary(content);
    notebook.summary = result.summary;
    await notebook.save();
    res.json({ summary: result.summary });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get description
router.get('/:id/description', async (req, res) => {
  try {
    const notebook = await Notebook.findById(req.params.id);
    if (!notebook) return res.status(404).json({ error: 'Notebook not found' });
    res.json({ description: notebook.description });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
