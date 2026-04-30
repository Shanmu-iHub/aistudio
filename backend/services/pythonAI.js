const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const PYTHON_AI_URL = process.env.PYTHON_AI_URL || 'http://127.0.0.1:8000';
const MAX_RETRIES = 4;
const RETRY_DELAYS = [5000, 10000, 20000, 30000];

const client = axios.create({ baseURL: PYTHON_AI_URL, timeout: 180000 });

function extractError(err) {
  const pyError = err.response?.data?.error || err.response?.data?.detail;
  if (pyError) return new Error(pyError);
  return new Error(err.message || 'Python AI request failed');
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function wakeUp() {
  try {
    await axios.get(`${PYTHON_AI_URL}/health`, { timeout: 60000 });
  } catch (e) { /* ignore — still try the real request */ }
}

async function withRetry(fn, label = 'request') {
  let lastErr;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = err.response?.status;
      const isRetryable = status === 502 || status === 503 || status === 504 || !status;
      if (!isRetryable || attempt === MAX_RETRIES) break;
      const delay = RETRY_DELAYS[attempt] || 30000;
      console.warn(`⚠️  Python AI ${label} failed (attempt ${attempt + 1}/${MAX_RETRIES + 1}), status=${status || err.code}, retrying in ${delay / 1000}s…`);
      await sleep(delay);
    }
  }
  throw extractError(lastErr);
}

async function processSource(type, data, filePath) {
  await wakeUp();
  return withRetry(async () => {
    const form = new FormData();
    form.append('type', type);
    if (type === 'pdf' && filePath) {
      // Use buffer instead of stream — streams abort if Render takes time to wake up
      const fileBuffer = fs.readFileSync(filePath);
      const fileName = path.basename(filePath);
      form.append('file', fileBuffer, { filename: fileName, contentType: 'application/pdf' });
    } else if (type === 'url' || type === 'youtube') {
      form.append('url', data);
    } else if (type === 'text') {
      form.append('content', data);
    }
    const response = await client.post('/process/source', form, { headers: form.getHeaders() });
    return response.data;
  }, 'processSource');
}

async function chat(content, question) {
  await wakeUp();
  return withRetry(async () => {
    const response = await client.post('/chat', { content, question });
    return response.data;
  }, 'chat');
}

async function generate(type, content, notebookId) {
  await wakeUp();
  return withRetry(async () => {
    const response = await client.post(`/generate/${type}`, { content, notebook_id: notebookId });
    return response.data;
  }, 'generate/' + type);
}

async function generateSummary(content) {
  await wakeUp();
  return withRetry(async () => {
    const response = await client.post('/generate/summary', { content });
    return response.data;
  }, 'generateSummary');
}

async function extras(type, body) {
  await wakeUp();
  return withRetry(async () => {
    const response = await client.post(`/extras/${type}`, body);
    return response.data;
  }, 'extras/' + type);
}

module.exports = { processSource, chat, generate, generateSummary, extras };
