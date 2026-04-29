const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Artifact = require('../models/Artifact');

router.get('/download/:artifact_id', async (req, res) => {
  try {
    const artifact = await Artifact.findById(req.params.artifact_id);
    if (!artifact) return res.status(404).json({ error: 'Artifact not found' });

    if (artifact.content_json) {
      // It has JSON data, generate CSV or JSON on the fly without needing the file!
      const data = artifact.content_json;
      let csvContent = "";
      
      // If it's a Quiz or Flashcards, it might be nested, e.g., { "quiz": [...] }
      // Let's find the array if it's nested
      let arrayData = Array.isArray(data) ? data : null;
      if (!arrayData && typeof data === 'object') {
        for (const key in data) {
          if (Array.isArray(data[key])) {
            arrayData = data[key];
            break;
          }
        }
      }

      if (arrayData && arrayData.length > 0) {
        // Extract headers
        const headers = Object.keys(arrayData[0]);
        csvContent += headers.join(',') + '\n';
        
        // Extract rows
        for (const row of arrayData) {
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
        return res.send(csvContent);
      } else {
        // Fallback to JSON if it's not a flat array
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}.json"`);
        return res.json(artifact.content_json);
      }
    } else if (artifact.file_url) {
      // Only fetch file_url if there's no content_json (e.g. for Audio mp3, PPTX)
      let filePath = artifact.file_url;
      if (filePath.startsWith('/storage/')) {
        // Fetch from Python AI
        const pythonUrl = process.env.PYTHON_AI_URL || 'https://notebookllm-3ac7.onrender.com';
        const fileUrl = `${pythonUrl}${filePath}`;
        
        try {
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
          return res.status(404).json({ error: 'File not found on Python AI server. Please generate a new artifact.' });
        }
      }

      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on disk. Please generate a new artifact.' });

      const ext = path.extname(filePath);
      const mimeMap = {
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        '.mp3': 'audio/mpeg',
        '.json': 'application/json',
        '.txt': 'text/plain'
      };
      res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}${ext}"`);
      return fs.createReadStream(filePath).pipe(res);
    } else {
      res.status(400).json({ error: 'No downloadable content' });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
