require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

// Ensure storage directory exists
const storagePath = path.resolve(__dirname, process.env.STORAGE_PATH || '../storage');
if (!fs.existsSync(storagePath)) fs.mkdirSync(storagePath, { recursive: true });

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve storage files
app.use('/storage', express.static(storagePath));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// Routes
app.use('/api/notebooks', require('./routes/notebooks'));

// Extended timeout for all AI-backed routes (handles Render cold-start wake-up)
app.use('/api/sources', (req, res, next) => { res.setTimeout(300000); next(); });
app.use('/api/chat', (req, res, next) => { res.setTimeout(300000); next(); });
app.use('/api/generate', (req, res, next) => { res.setTimeout(300000); next(); });
app.use('/api', (req, res, next) => { if (req.path.startsWith('/download')) { res.setTimeout(600000); } next(); });

app.use('/api/sources', require('./routes/sources'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api', require('./routes/generate'));
app.use('/api', require('./routes/download'));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// Connect MongoDB and start
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/notebookllm')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      console.log(`🚀 Backend at http://localhost:${PORT}`);

      // ── Keep-alive pinger: prevent Render free tier from sleeping ──────────
      const PYTHON_AI_URL = process.env.PYTHON_AI_URL;
      if (PYTHON_AI_URL) {
        const axios = require('axios');
        setInterval(async () => {
          try {
            await axios.get(`${PYTHON_AI_URL}/health`, { timeout: 10000 });
            console.log('💓 Python AI keep-alive ping OK');
          } catch (e) {
            console.warn('⚠️  Python AI keep-alive ping failed:', e.message);
          }
        }, 10 * 60 * 1000); // every 10 minutes
        console.log(`💓 Keep-alive pinger started for ${PYTHON_AI_URL}`);
      } else {
        console.warn('⚠️  PYTHON_AI_URL not set — skipping keep-alive pinger');
      }
    });
  })
  .catch(err => {
    console.error('❌ MongoDB error:', err.message);
    process.exit(1);
  });
