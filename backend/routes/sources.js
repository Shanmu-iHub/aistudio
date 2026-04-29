const express = require('express');
const router = express.Router();
const Source = require('../models/Source');
const Notebook = require('../models/Notebook');
const upload = require('../middleware/upload');
const pythonAI = require('../services/pythonAI');

// Add URL/YouTube/text source
router.post('/add', async (req, res) => {
  try {
    const { notebook_id, type, content, url, title } = req.body;
    if (!notebook_id || !type) return res.status(400).json({ error: 'notebook_id and type are required' });
    const notebook = await Notebook.findById(notebook_id);
    if (!notebook) return res.status(404).json({ error: 'Notebook not found' });

    let extractedContent = '', metadata = {}, sourceTitle = title || '';

    if (type === 'text') {
      extractedContent = content || '';
      sourceTitle = title || 'Text Note';
    } else if (type === 'url' || type === 'youtube') {
      if (!url) return res.status(400).json({ error: 'URL is required' });
      const result = await pythonAI.processSource(type, url, null);
      extractedContent = result.content || '';
      metadata = result.metadata || {};
      sourceTitle = result.title || url;
    }

    const source = await Source.create({ notebook_id, type, title: sourceTitle, content: extractedContent, metadata, created_at: new Date() });
    await Notebook.findByIdAndUpdate(notebook_id, { $addToSet: { sources: source._id } });
    res.status(201).json(source);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Upload PDF
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { notebook_id } = req.body;
    if (!notebook_id) return res.status(400).json({ error: 'notebook_id is required' });
    if (!req.file) return res.status(400).json({ error: 'PDF file is required' });
    const notebook = await Notebook.findById(notebook_id);
    if (!notebook) return res.status(404).json({ error: 'Notebook not found' });

    const result = await pythonAI.processSource('pdf', null, req.file.path);
    const source = await Source.create({
      notebook_id, type: 'pdf',
      title: req.file.originalname,
      content: result.content || '',
      metadata: { filename: req.file.originalname, pages: result.metadata?.pages, ...result.metadata },
      file_path: req.file.path,
      created_at: new Date()
    });
    await Notebook.findByIdAndUpdate(notebook_id, { $addToSet: { sources: source._id } });
    res.status(201).json(source);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get source
router.get('/:id', async (req, res) => {
  try {
    const source = await Source.findById(req.params.id);
    if (!source) return res.status(404).json({ error: 'Source not found' });
    res.json(source);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete source
router.delete('/:id', async (req, res) => {
  try {
    const source = await Source.findByIdAndDelete(req.params.id);
    if (!source) return res.status(404).json({ error: 'Source not found' });
    await Notebook.findByIdAndUpdate(source.notebook_id, { $pull: { sources: source._id } });
    res.json({ message: 'Source deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Full text of source
router.get('/:id/fulltext', async (req, res) => {
  try {
    const source = await Source.findById(req.params.id);
    if (!source) return res.status(404).json({ error: 'Source not found' });
    res.json({ content: source.content, title: source.title });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Study guide for source
router.get('/:id/guide', async (req, res) => {
  try {
    const source = await Source.findById(req.params.id);
    if (!source) return res.status(404).json({ error: 'Source not found' });
    const result = await pythonAI.generateSummary(source.content);
    res.json({ guide: result.summary, title: source.title });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
