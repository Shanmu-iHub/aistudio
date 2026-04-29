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
        const storagePath = path.resolve(__dirname, '../../storage');
        filePath = path.join(storagePath, filePath.replace('/storage/', ''));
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
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}.json"`);
      res.json(artifact.content_json);
    } else {
      res.status(400).json({ error: 'No downloadable content' });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
