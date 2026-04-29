const express = require('express');
const router = express.Router();
const Source = require('../models/Source');
const pythonAI = require('../services/pythonAI');

// ── Helper: get notebook content ──────────────────────────────────────────────
async function getNotebookContent(notebookId) {
  const sources = await Source.find({ notebook_id: notebookId });
  return sources
    .map(s => (s.title ? `[${s.title}]\n` : '') + (s.content || ''))
    .filter(c => c.trim())
    .join('\n\n---\n\n');
}

// ── Chat query ────────────────────────────────────────────────────────────────
router.post('/query', async (req, res) => {
  try {
    const { notebook_id, question } = req.body;
    if (!notebook_id || !question) return res.status(400).json({ error: 'notebook_id and question are required' });

    const content = await getNotebookContent(notebook_id);
    if (!content.trim()) return res.json({ answer: 'No sources found. Please add some sources first.', sources: [] });

    const result = await pythonAI.chat(content, question);
    res.json({ answer: result.answer, sources: result.sources || [] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Web Search ────────────────────────────────────────────────────────────────
router.post('/web-search', async (req, res) => {
  try {
    const { notebook_id, query } = req.body;
    if (!notebook_id) return res.status(400).json({ error: 'notebook_id is required' });
    const content = await getNotebookContent(notebook_id);
    const result = await pythonAI.extras('web-search', { content, query });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Recommend Videos ─────────────────────────────────────────────────────────
router.post('/recommend-videos', async (req, res) => {
  try {
    const { notebook_id } = req.body;
    if (!notebook_id) return res.status(400).json({ error: 'notebook_id is required' });
    const content = await getNotebookContent(notebook_id);
    const result = await pythonAI.extras('recommend-videos', { content });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Recommend Sources ─────────────────────────────────────────────────────────
router.post('/recommend-sources', async (req, res) => {
  try {
    const { notebook_id } = req.body;
    if (!notebook_id) return res.status(400).json({ error: 'notebook_id is required' });
    const content = await getNotebookContent(notebook_id);
    const result = await pythonAI.extras('recommend-sources', { content });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Deep Think ────────────────────────────────────────────────────────────────
router.post('/deep-think', async (req, res) => {
  try {
    const { notebook_id, question } = req.body;
    if (!notebook_id || !question) return res.status(400).json({ error: 'notebook_id and question are required' });
    const content = await getNotebookContent(notebook_id);
    const result = await pythonAI.extras('deep-think', { content, question });
    res.json(result);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
