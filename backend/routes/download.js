const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Artifact = require('../models/Artifact');
const PDFDocument = require('pdfkit');
const docx = require('docx');
const { Document, Packer, Paragraph, TextRun, HeadingLevel } = docx;

router.get('/download/:artifact_id', async (req, res) => {
  try {
    const artifact = await Artifact.findById(req.params.artifact_id);
    if (!artifact) return res.status(404).json({ error: 'Artifact not found' });

    const type = artifact.type;
    const data = artifact.content_json;

    // 1. Report -> DOCX
    if (type === 'report' && data) {
      const doc = new Document({
        sections: [{
          properties: {},
          children: [
            new Paragraph({ text: data.title || "Report", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: "Executive Summary", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: data.executive_summary || "" }),
            new Paragraph({ text: "Key Findings", heading: HeadingLevel.HEADING_2 }),
            ...(data.key_findings || []).map(f => new Paragraph({ text: `• ${f}` })),
            new Paragraph({ text: "Detailed Analysis", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: data.detailed_analysis || "" }),
            new Paragraph({ text: "Conclusions", heading: HeadingLevel.HEADING_2 }),
            new Paragraph({ text: data.conclusions || "" }),
            new Paragraph({ text: "Recommendations", heading: HeadingLevel.HEADING_2 }),
            ...(data.recommendations || []).map(r => new Paragraph({ text: `• ${r}` }))
          ]
        }]
      });
      const b64string = await Packer.toBuffer(doc);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="report_${artifact._id}.docx"`);
      return res.send(b64string);
    }

    // 2. Mindmap, Infographic, Flashcards -> PDF
    if (['mindmap', 'infographic', 'flashcards'].includes(type) && data) {
      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_${artifact._id}.pdf"`);
      doc.pipe(res);
      
      if (type === 'mindmap') {
        doc.fontSize(24).text(data.topic || 'Mind Map', { align: 'center' }).moveDown();
        (data.nodes || []).forEach(node => {
          doc.fontSize(16).text(node.label || '');
          (node.children || []).forEach(child => {
            doc.fontSize(12).text(`  • ${child}`);
          });
          doc.moveDown();
        });
      } else if (type === 'flashcards') {
        doc.fontSize(24).text(data.title || 'Flashcards', { align: 'center' }).moveDown();
        (data.cards || []).forEach((c, i) => {
          doc.fontSize(14).text(`Q${i+1}: ${c.front}`, { underline: true });
          doc.fontSize(12).text(`A: ${c.back}`).moveDown();
        });
      } else if (type === 'infographic') {
        doc.fontSize(24).text(data.title || 'Infographic', { align: 'center' }).moveDown();
        doc.fontSize(14).text(data.subtitle || '', { align: 'center' }).moveDown();
        (data.key_stats || []).forEach(s => doc.fontSize(16).text(`${s.icon || ''} ${s.value} - ${s.label}`));
        doc.moveDown();
        (data.sections || []).forEach(sec => {
          doc.fontSize(18).text(sec.heading || '');
          (sec.points || []).forEach(p => doc.fontSize(12).text(`• ${p}`));
          doc.moveDown();
        });
      }
      doc.end();
      return;
    }

    // 3. Quiz, Table -> CSV
    if (['quiz', 'table'].includes(type) && data) {
      let csvContent = "";
      if (type === 'table') {
        const headers = data.headers || [];
        csvContent += headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(',') + '\n';
        (data.rows || []).forEach(row => {
          const arr = Array.isArray(row) ? row : [row];
          csvContent += arr.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',') + '\n';
        });
      } else if (type === 'quiz') {
        const questions = data.questions || (Array.isArray(data) ? data : []);
        csvContent += '"Question","Option A","Option B","Option C","Option D","Answer","Explanation"\n';
        questions.forEach(q => {
          const opts = q.options || [];
          const optA = opts[0] || '';
          const optB = opts[1] || '';
          const optC = opts[2] || '';
          const optD = opts[3] || '';
          const row = [q.question, optA, optB, optC, optD, q.answer, q.explanation].map(c => `"${String(c || '').replace(/"/g, '""')}"`);
          csvContent += row.join(',') + '\n';
        });
      }
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_${artifact._id}.csv"`);
      return res.send(csvContent);
    }

    // 4. Video, Audio, PPTX
    if (artifact.file_url) {
      let filePath = artifact.file_url;
      if (filePath.startsWith('/storage/')) {
        const pythonUrl = process.env.PYTHON_AI_URL || 'https://notebookllm-3ac7.onrender.com';
        const fileUrl = `${pythonUrl}${filePath}`;
        try {
          const axios = require('axios');
          const response = await axios({ method: 'GET', url: fileUrl, responseType: 'stream' });
          const ext = path.extname(filePath);
          const mimeMap = {
            '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            '.mp3': 'audio/mpeg',
            '.mp4': 'video/mp4',
            '.json': 'application/json'
          };
          res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
          res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}${ext}"`);
          return response.data.pipe(res);
        } catch (error) {
          return res.status(404).json({ error: 'File not found on Python AI server.' });
        }
      }

      if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on disk.' });
      const ext = path.extname(filePath);
      const mimeMap = { '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
      res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${artifact.type}_${artifact._id}${ext}"`);
      return fs.createReadStream(filePath).pipe(res);
    }

    // Fallback JSON
    if (data) {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_${artifact._id}.json"`);
      return res.json(data);
    }

    res.status(400).json({ error: 'No downloadable content' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
