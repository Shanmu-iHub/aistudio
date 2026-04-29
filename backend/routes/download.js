const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Artifact = require('../models/Artifact');

router.get('/download/:artifact_id', async (req, res) => {
  try {
    const artifact = await Artifact.findById(req.params.artifact_id);
    if (!artifact) return res.status(404).json({ error: 'Artifact not found' });

    if (artifact.file_url) {
      let filePath = artifact.file_url;
      if (filePath.startsWith('/storage/')) {
        // Fetch from Python AI
        const pythonUrl = process.env.PYTHON_AI_URL || 'http://127.0.0.1:8000';
        const fileUrl = `${pythonUrl}${filePath}`;
        
        try {
          const fetch = require('node-fetch'); // We'll need to make sure we use standard http/https or axios
          // Wait, backend has axios installed, let's use axios
          const axios = require('axios');
          const response = await axios({
            method: 'GET',
            url: fileUrl,
            responseType: 'stream'
          });
          
          const ext = path.extname(filePath);
          const mimeMap = {
            '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            '.mp3': 'audio/mpeg',
            '.json': 'application/json',
            '.txt': 'text/plain'
          };
          res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
          res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}${ext}"`);
          return response.data.pipe(res);
        } catch (error) {
          return res.status(404).json({ error: 'File not found on Python AI server' });
        }
      }

      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on disk' });

      const ext = path.extname(filePath);
      const mimeMap = {
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        '.mp3': 'audio/mpeg',
        '.json': 'application/json',
        '.txt': 'text/plain'
      };
      res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}${ext}"`);
      fs.createReadStream(filePath).pipe(res);
    } else if (artifact.content_json) {
      // Convert JSON array to CSV
      const data = artifact.content_json;
      let csvContent = "";
      
      if (Array.isArray(data) && data.length > 0) {
        // Extract headers
        const headers = Object.keys(data[0]);
        csvContent += headers.join(',') + '\n';
        
        // Extract rows
        for (const row of data) {
          const values = headers.map(h => {
            let val = row[h] === null || row[h] === undefined ? '' : String(row[h]);
            // Escape quotes and wrap in quotes if contains comma
            val = val.replace(/"/g, '""');
            if (val.search(/("|,|\n)/g) >= 0) val = `"${val}"`;
            return val;
          });
          csvContent += values.join(',') + '\n';
        }
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}.csv"`);
        res.send(csvContent);
      } else {
        // Fallback to JSON if it's not a flat array
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}.json"`);
        res.json(artifact.content_json);
      }
    } else {
      res.status(400).json({ error: 'No downloadable content' });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
