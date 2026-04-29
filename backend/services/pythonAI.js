const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const PYTHON_AI_URL = process.env.PYTHON_AI_URL || 'http://127.0.0.1:8000';

const client = axios.create({ baseURL: PYTHON_AI_URL, timeout: 120000 });

// Extract the real error message from Python AI responses
function extractError(err) {
  const pyError = err.response?.data?.error || err.response?.data?.detail;
  if (pyError) return new Error(pyError);
  return new Error(err.message || 'Python AI request failed');
}

async function processSource(type, data, filePath) {
  try {
    const form = new FormData();
    form.append('type', type);
    if (type === 'pdf' && filePath) {
      form.append('file', fs.createReadStream(filePath));
    } else if (type === 'url' || type === 'youtube') {
      form.append('url', data);
    } else if (type === 'text') {
      form.append('content', data);
    }
    const response = await client.post('/process/source', form, { headers: form.getHeaders() });
    return response.data;
  } catch (err) { throw extractError(err); }
}

async function chat(content, question) {
  try {
    const response = await client.post('/chat', { content, question });
    return response.data;
  } catch (err) { throw extractError(err); }
}

async function generate(type, content, notebookId) {
  try {
    const response = await client.post(`/generate/${type}`, { content, notebook_id: notebookId });
    return response.data;
  } catch (err) { throw extractError(err); }
}

async function generateSummary(content) {
  try {
    const response = await client.post('/generate/summary', { content });
    return response.data;
  } catch (err) { throw extractError(err); }
}

async function extras(type, body) {
  try {
    const response = await client.post(`/extras/${type}`, body);
    return response.data;
  } catch (err) { throw extractError(err); }
}

module.exports = { processSource, chat, generate, generateSummary, extras };
