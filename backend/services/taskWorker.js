const Task = require('../models/Task');
const Artifact = require('../models/Artifact');
const Notebook = require('../models/Notebook');
const Source = require('../models/Source');
const pythonAI = require('./pythonAI');

async function runTask(taskId, type, notebookId) {
  try {
    await Task.findByIdAndUpdate(taskId, { status: 'running' });

    const sources = await Source.find({ notebook_id: notebookId });
    const content = sources
      .map(s => (s.title ? `[${s.title}]\n` : '') + (s.content || ''))
      .filter(c => c.trim())
      .join('\n\n---\n\n');

    if (!content.trim()) throw new Error('No content available in notebook sources. Please add sources first.');

    const result = await pythonAI.generate(type, content, notebookId.toString());

    const artifact = await Artifact.create({
      notebook_id: notebookId,
      type,
      file_url: result.file_url || '',
      content_json: result.content_json || null,
      created_at: new Date()
    });

    await Task.findByIdAndUpdate(taskId, { status: 'completed', result_id: artifact._id });
    console.log(`✅ Task ${taskId} (${type}) completed`);
  } catch (error) {
    console.error(`❌ Task ${taskId} failed:`, error.message);
    await Task.findByIdAndUpdate(taskId, { status: 'failed', error: error.message });
  }
}

module.exports = { runTask };
