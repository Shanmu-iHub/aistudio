require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const API_BASE = process.env.API_BASE || 'http://localhost:3001';
const client = axios.create({ baseURL: API_BASE, timeout: 30000 });

// Tool definitions
const TOOLS = {
  create_notebook: {
    description: 'Create a new notebook',
    params: ['name', 'description'],
    handler: async (params) => {
      const res = await client.post('/api/notebooks', params);
      return res.data;
    }
  },
  add_source: {
    description: 'Add a source to a notebook',
    params: ['notebook_id', 'type', 'url', 'content', 'title'],
    handler: async (params) => {
      const res = await client.post('/api/sources/add', params);
      return res.data;
    }
  },
  query_notebook: {
    description: 'Ask a question about a notebook',
    params: ['notebook_id', 'question'],
    handler: async (params) => {
      const res = await client.post('/api/chat/query', params);
      return res.data;
    }
  },
  generate_quiz: {
    description: 'Generate a quiz for a notebook',
    params: ['notebook_id'],
    handler: async (params) => {
      const res = await client.post('/api/generate/quiz', params);
      return res.data;
    }
  },
  generate_flashcards: {
    description: 'Generate flashcards for a notebook',
    params: ['notebook_id'],
    handler: async (params) => {
      const res = await client.post('/api/generate/flashcards', params);
      return res.data;
    }
  },
  generate_slides: {
    description: 'Generate a PowerPoint presentation',
    params: ['notebook_id'],
    handler: async (params) => {
      const res = await client.post('/api/generate/ppt', params);
      return res.data;
    }
  },
  generate_audio: {
    description: 'Generate an audio summary',
    params: ['notebook_id'],
    handler: async (params) => {
      const res = await client.post('/api/generate/audio', params);
      return res.data;
    }
  },
  generate_mindmap: {
    description: 'Generate a mindmap',
    params: ['notebook_id'],
    handler: async (params) => {
      const res = await client.post('/api/generate/mindmap', params);
      return res.data;
    }
  },
  get_task_status: {
    description: 'Get the status of a generation task',
    params: ['task_id'],
    handler: async (params) => {
      const res = await client.get(`/api/task/${params.task_id}/status`);
      return res.data;
    }
  },
  list_notebooks: {
    description: 'List all notebooks',
    params: [],
    handler: async () => {
      const res = await client.get('/api/notebooks');
      return res.data;
    }
  }
};

// List available tools
app.get('/tools', (req, res) => {
  const tools = Object.entries(TOOLS).map(([name, tool]) => ({
    name,
    description: tool.description,
    params: tool.params
  }));
  res.json({ tools });
});

// Execute a tool
app.post('/tools/:name', async (req, res) => {
  const { name } = req.params;
  const tool = TOOLS[name];
  if (!tool) return res.status(404).json({ error: `Tool '${name}' not found` });

  try {
    const result = await tool.handler(req.body);
    res.json({ tool: name, result });
  } catch (err) {
    const msg = err.response?.data?.error || err.message;
    res.status(500).json({ error: msg });
  }
});

// Health
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'MCP Server', tools: Object.keys(TOOLS).length }));

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`🔧 MCP Server running at http://localhost:${PORT}`));
