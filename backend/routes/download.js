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
      
      if (type === 'mindmap') {
        // ── Visual Mind Map PDF (landscape) ──────────────────────────────────
        const doc = new PDFDocument({ size: 'A3', layout: 'landscape', margin: 30 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="mindmap_${artifact._id}.pdf"`);
        doc.pipe(res);

        const W = doc.page.width;
        const H = doc.page.height;
        const cx = W / 2;
        const cy = H / 2;

        const COLORS = ['#2563EB', '#7C3AED', '#0891B2', '#059669', '#DC2626', '#D97706', '#DB2777', '#4F46E5'];
        const nodes = data.nodes || [];

        // ── Helper: wrap text ──────────────────────────────────────────
        const drawWrappedText = (text, x, y, maxWidth, fontSize, color) => {
          doc.save().fillColor(color).fontSize(fontSize);
          doc.text(text, x - maxWidth / 2, y - fontSize * 0.7, { width: maxWidth, align: 'center', lineBreak: true });
          doc.restore();
        };

        // ── Draw connecting line ──────────────────────────────────────
        const drawLine = (x1, y1, x2, y2, color) => {
          doc.save().strokeColor(color).lineWidth(2).moveTo(x1, y1).lineTo(x2, y2).stroke().restore();
        };

        // ── Central node ────────────────────────────────────────────
        const centerR = 60;
        doc.save().circle(cx, cy, centerR).fillColor('#1E3A8A').fill();
        doc.circle(cx, cy, centerR).strokeColor('#60A5FA').lineWidth(3).stroke();
        const topicText = (data.topic || 'Mind Map').substring(0, 40);
        doc.save().fillColor('#FFFFFF').fontSize(13).text(topicText, cx - 55, cy - 15, { width: 110, align: 'center', lineBreak: true }).restore();

        // ── Branch nodes ─────────────────────────────────────────────
        const angleStep = (2 * Math.PI) / Math.max(nodes.length, 1);
        const branchR = 38;
        const orbitRadius = Math.min(W, H) * 0.30;

        nodes.forEach((node, ni) => {
          const angle = ni * angleStep - Math.PI / 2;
          const bx = cx + orbitRadius * Math.cos(angle);
          const by = cy + orbitRadius * Math.sin(angle);
          const branchColor = COLORS[ni % COLORS.length];

          // Line from center to branch
          const lineStartX = cx + (centerR + 2) * Math.cos(angle);
          const lineStartY = cy + (centerR + 2) * Math.sin(angle);
          drawLine(lineStartX, lineStartY, bx, by, branchColor);

          // Branch circle
          doc.save().circle(bx, by, branchR).fillColor(branchColor).fill().restore();
          const labelText = (node.label || '').substring(0, 30);
          doc.save().fillColor('#FFFFFF').fontSize(10).text(labelText, bx - 34, by - 12, { width: 68, align: 'center', lineBreak: true }).restore();

          // ── Child nodes ─────────────────────────────────────────
          const children = node.children || [];
          const childR = 24;
          const childOrbit = 105;
          const childAngleSpread = Math.PI * 0.55;
          const childBaseAngle = angle - childAngleSpread / 2;
          const childStep = children.length > 1 ? childAngleSpread / (children.length - 1) : 0;

          children.forEach((child, ci) => {
            const ca = children.length === 1 ? angle : childBaseAngle + ci * childStep;
            const chx = bx + childOrbit * Math.cos(ca);
            const chy = by + childOrbit * Math.sin(ca);

            // Clamp to page
            const safex = Math.max(childR + 5, Math.min(W - childR - 5, chx));
            const safey = Math.max(childR + 5, Math.min(H - childR - 5, chy));

            // Line from branch to child
            const cLineX = bx + (branchR + 1) * Math.cos(ca);
            const cLineY = by + (branchR + 1) * Math.sin(ca);
            doc.save().strokeColor(branchColor).lineWidth(1.5).opacity(0.7)
              .moveTo(cLineX, cLineY).lineTo(safex, safey).stroke().restore();

            // Child circle
            doc.save().circle(safex, safey, childR).fillColor('#EFF6FF').fill();
            doc.circle(safex, safey, childR).strokeColor(branchColor).lineWidth(1.5).stroke().restore();
            const childText = String(child || '').substring(0, 25);
            drawWrappedText(childText, safex, safey, childR * 1.8, 8, '#1E3A8A');
          });
        });

        doc.end();
        return;
      }
      
      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_${artifact._id}.pdf"`);
      doc.pipe(res);
      
      if (type === 'flashcards') {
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
