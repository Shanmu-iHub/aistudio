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
        // ── Visual Mind Map PDF — horizontal layout matching the UI ───────────
        const doc = new PDFDocument({ size: 'A3', layout: 'landscape', margin: 40, autoFirstPage: true });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="mindmap_${artifact._id}.pdf"`);
        doc.pipe(res);

        const W = doc.page.width;
        const H = doc.page.height;

        // Light grey background
        doc.rect(0, 0, W, H).fill('#F8FAFC');

        const branches = data.nodes || data.branches || [];
        const topic = data.topic || data.title || 'Mind Map';

        // ── Layout constants ──────────────────────────────────────────────────
        const ROOT_X = 80;            // root pill left edge
        const ROOT_W = 220;           // root pill width
        const ROOT_H = 50;
        const BRANCH_X = ROOT_X + ROOT_W + 80;  // branch pills left edge
        const BRANCH_W = 180;
        const BRANCH_H = 36;
        const CHILD_X = BRANCH_X + BRANCH_W + 80;  // child pills left edge
        const CHILD_W = 160;
        const CHILD_H = 30;
        const CHILD_GAP = 14;
        const BRANCH_MIN_GAP = 24;

        // ── Helper: resolve child label (string or object) ──────────────────
        const resolveLabel = (c) => {
          if (typeof c === 'string') return c;
          return String(c.label || c.name || c.text || c.title || JSON.stringify(c)).substring(0, 40);
        };

        // ── Page title header ─────────────────────────────────────────────────
        const HEADER_H = 60;
        // "Mind Map" label
        doc.save().fillColor('#1E3A8A').font('Helvetica-Bold').fontSize(22)
          .text('Mind Map', 40, 22, { align: 'left' });
        doc.restore();
        // Topic subtitle
        doc.save().fillColor('#64748B').font('Helvetica').fontSize(12)
          .text(topic, 40, 48, { align: 'left' });
        doc.restore();
        // Divider line
        doc.save().strokeColor('#E2E8F0').lineWidth(1).moveTo(40, 62).lineTo(W - 40, 62).stroke().restore();

        // ── Compute total height needed for each branch ──────────────────────
        const branchHeights = branches.map(b => {
          const kids = b.children || b.subtopics || [];
          return Math.max(BRANCH_H, kids.length * (CHILD_H + CHILD_GAP) - CHILD_GAP);
        });
        const totalH = branchHeights.reduce((a, v) => a + v + BRANCH_MIN_GAP, -BRANCH_MIN_GAP);
        const usableH = H - HEADER_H - 40;
        const startY = HEADER_H + Math.max(20, (usableH - totalH) / 2);

        // ── Draw root pill ───────────────────────────────────────────────────
        const rootY = startY + totalH / 2 - ROOT_H / 2;
        const rootMidX = ROOT_X + ROOT_W;
        const rootMidY = rootY + ROOT_H / 2;
        const rootR = ROOT_H / 2;

        // Shadow
        doc.save().opacity(0.08).roundedRect(ROOT_X + 4, rootY + 4, ROOT_W, ROOT_H, rootR).fill('#1E3A8A').restore();
        // Fill
        doc.roundedRect(ROOT_X, rootY, ROOT_W, ROOT_H, rootR).fill('#2563EB');
        // Text
        doc.save().fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11)
          .text(topic.toUpperCase(), ROOT_X + 14, rootMidY - 7, { width: ROOT_W - 28, align: 'center', lineBreak: false });
        doc.restore();

        // ── Draw branches ─────────────────────────────────────────────────────
        let curY = startY;

        branches.forEach((branch, bi) => {
          const bHeight = branchHeights[bi];
          const bCenterY = curY + bHeight / 2;
          const bMidX = BRANCH_X + BRANCH_W / 2;
          const bTop = bCenterY - BRANCH_H / 2;
          const bLabel = resolveLabel(branch);
          const kids = branch.children || branch.subtopics || branch.sub_topics || [];

          // ── Line: root right edge → branch left edge ─────────────────────
          doc.save().strokeColor('#BFDBFE').lineWidth(1.5)
            .moveTo(rootMidX, rootMidY)
            .lineTo(BRANCH_X, bCenterY)
            .stroke().restore();

          // ── Branch pill (white with blue border, expand arrow) ───────────
          // Shadow
          doc.save().opacity(0.06).roundedRect(BRANCH_X + 3, bTop + 3, BRANCH_W, BRANCH_H, 12).fill('#93C5FD').restore();
          // Fill
          doc.roundedRect(BRANCH_X, bTop, BRANCH_W, BRANCH_H, 12).fill('#FFFFFF');
          doc.roundedRect(BRANCH_X, bTop, BRANCH_W, BRANCH_H, 12).strokeColor('#BFDBFE').lineWidth(1.5).stroke();
          // Small blue dot
          doc.save().circle(BRANCH_X + 14, bCenterY, 5).fill('#60A5FA').restore();
          // Text
          doc.save().fillColor('#1E293B').font('Helvetica-Bold').fontSize(9)
            .text(bLabel, BRANCH_X + 24, bCenterY - 5, { width: BRANCH_W - 36, align: 'left', lineBreak: false });
          doc.restore();
          // Arrow ▸
          if (kids.length > 0) {
            doc.save().fillColor('#60A5FA').font('Helvetica').fontSize(10)
              .text('▸', BRANCH_X + BRANCH_W - 18, bCenterY - 5, { width: 12, align: 'left' });
            doc.restore();
          }

          // ── Child nodes ───────────────────────────────────────────────────
          if (kids.length > 0) {
            const childTotalH = kids.length * (CHILD_H + CHILD_GAP) - CHILD_GAP;
            let childY = bCenterY - childTotalH / 2;

            kids.forEach((child, ci) => {
              const cCenterY = childY + CHILD_H / 2;
              const cLabel = resolveLabel(child);

              // Line: branch right → child left
              doc.save().strokeColor('#DBEAFE').lineWidth(1.2)
                .moveTo(BRANCH_X + BRANCH_W, bCenterY)
                .lineTo(CHILD_X, cCenterY)
                .stroke().restore();

              // Child pill
              doc.save().opacity(0.05).roundedRect(CHILD_X + 2, childY + 2, CHILD_W, CHILD_H, 10).fill('#93C5FD').restore();
              doc.roundedRect(CHILD_X, childY, CHILD_W, CHILD_H, 10).fill('#EFF6FF');
              doc.roundedRect(CHILD_X, childY, CHILD_W, CHILD_H, 10).strokeColor('#BFDBFE').lineWidth(1).stroke();
              // Bullet
              doc.save().fillColor('#60A5FA').font('Helvetica').fontSize(9)
                .text('•', CHILD_X + 8, cCenterY - 5);
              doc.restore();
              // Text
              doc.save().fillColor('#1E40AF').font('Helvetica').fontSize(8)
                .text(cLabel, CHILD_X + 20, cCenterY - 5, { width: CHILD_W - 28, align: 'left', lineBreak: false });
              doc.restore();

              childY += CHILD_H + CHILD_GAP;
            });
          }

          curY += bHeight + BRANCH_MIN_GAP;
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

    // 4. PPT (Slides) -> PPTX — generated on-the-fly from content_json
    if (type === 'ppt' && data) {
      const PptxGenJS = require('pptxgenjs');
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE'; // 16:9

      // Title slide
      const titleSlide = pptx.addSlide();
      titleSlide.background = { color: '2563EB' };
      titleSlide.addText(data.title || 'Presentation', {
        x: 0.5, y: 2.5, w: '90%', h: 1.2,
        fontSize: 36, bold: true, color: 'FFFFFF', align: 'center'
      });
      titleSlide.addText('Generated by NotebookLLM AI', {
        x: 0.5, y: 4.0, w: '90%', h: 0.5,
        fontSize: 14, color: 'BFDBFE', align: 'center'
      });

      // Content slides
      const SLIDE_COLORS = ['1E40AF', '1D4ED8', '2563EB', '3B82F6', '1E3A8A'];
      (data.slides || []).forEach((slide, i) => {
        const s = pptx.addSlide();
        const bgColor = SLIDE_COLORS[i % SLIDE_COLORS.length];
        s.background = { color: bgColor };

        // Slide number badge
        s.addText(`${i + 1}`, {
          x: 0.3, y: 0.2, w: 0.5, h: 0.5,
          fontSize: 12, color: 'FFFFFF', bold: true, align: 'center',
          fill: { color: '60A5FA' }, shape: pptx.ShapeType.roundRect, rounding: 0.5
        });

        // Title
        s.addText(slide.title || `Slide ${i + 1}`, {
          x: 0.5, y: 0.8, w: '90%', h: 0.9,
          fontSize: 28, bold: true, color: 'FFFFFF'
        });

        // Divider line
        s.addShape(pptx.ShapeType.rect, {
          x: 0.5, y: 1.7, w: 3, h: 0.04,
          fill: { color: '60A5FA' }, line: { color: '60A5FA' }
        });

        // Bullet points
        const bullets = slide.bullets || slide.points || slide.content || [];
        const bulletArr = Array.isArray(bullets) ? bullets : [String(bullets)];
        if (bulletArr.length > 0) {
          const bulletText = bulletArr.map(b => ({ text: `• ${b}`, options: { breakLine: true } }));
          s.addText(bulletText, {
            x: 0.5, y: 2.0, w: '90%', h: 3.5,
            fontSize: 16, color: 'DBEAFE', valign: 'top'
          });
        }
      });

      const pptxBuffer = await pptx.write({ outputType: 'nodebuffer' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
      res.setHeader('Content-Disposition', `attachment; filename="slides_${artifact._id}.pptx"`);
      return res.send(pptxBuffer);
    }

    // 5. Audio -> re-generate MP3 on-the-fly from stored summary text
    if (type === 'audio' && data) {
      const gtts = require('node-gtts')('en');
      const os = require('os');
      const tmpFile = path.join(os.tmpdir(), `audio_${artifact._id}.mp3`);
      const spokenText = 'Welcome to NotebookLLM AI. Here is a summary of your notebook. ' + (data.summary || 'No summary available.');
      
      await new Promise((resolve, reject) => gtts.save(tmpFile, spokenText, (err) => err ? reject(err) : resolve()));
      
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Disposition', `attachment; filename="audio_${artifact._id}.mp3"`);
      const stream = fs.createReadStream(tmpFile);
      stream.pipe(res);
      stream.on('end', () => { try { fs.unlinkSync(tmpFile); } catch(e) {} });
      return;
    }

    // 6. Video -> Generate a real MP4 with slide visuals + TTS narration
    if (type === 'video' && data) {
      const { createCanvas } = require('@napi-rs/canvas');
      const ffmpeg = require('fluent-ffmpeg');
      const ffmpegPath = require('ffmpeg-static');
      const gtts = require('node-gtts')('en');
      const os = require('os');

      ffmpeg.setFfmpegPath(ffmpegPath);

      const slides = data.slides || [];
      if (slides.length === 0) return res.status(400).json({ error: 'No slides to render' });

      const SLIDE_DURATION = 7; // seconds per slide
      const WIDTH = 1920, HEIGHT = 1080;
      const tmpDir = path.join(os.tmpdir(), `video_${artifact._id}_${Date.now()}`);
      fs.mkdirSync(tmpDir, { recursive: true });

      // ── Helper: wrap text on canvas ─────────────────────────────────
      const wrapText = (ctx, text, x, y, maxW, lineH) => {
        const words = String(text || '').split(' ');
        let line = '';
        for (const word of words) {
          const test = line ? line + ' ' + word : word;
          if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, x, y);
            line = word;
            y += lineH;
          } else { line = test; }
        }
        if (line) ctx.fillText(line, x, y);
      };

      // ── 1. Render each slide as a 1920×1080 PNG (light grey, centered layout) ──
      // Accent colors cycle per slide
      const ACCENT_COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#059669', '#dc2626', '#d97706', '#db2777'];

      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        const canvas = createCanvas(WIDTH, HEIGHT);
        const ctx = canvas.getContext('2d');

        // ── Light grey/silver radial gradient background (matches UI) ──────
        const grad = ctx.createRadialGradient(WIDTH/2, HEIGHT/2, 100, WIDTH/2, HEIGHT/2, WIDTH * 0.75);
        grad.addColorStop(0, '#e8ecf4');
        grad.addColorStop(1, '#c8d3e8');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        const accent = slide.accent_color || ACCENT_COLORS[i % ACCENT_COLORS.length];
        const CX = WIDTH / 2;  // center X

        // ── Slide counter (top left) ─────────────────────────────────────
        ctx.fillStyle = 'rgba(37,99,235,0.12)';
        ctx.beginPath(); ctx.roundRect(50, 40, 130, 48, 24); ctx.fill();
        ctx.fillStyle = '#1e40af';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1} / ${slides.length}`, 115, 71);

        // ── Icon box (centered, top third) ──────────────────────────────
        const iconBoxSize = 140;
        const iconBoxY = 140;
        const iconBoxX = CX - iconBoxSize / 2;
        // Draw rounded square icon placeholder
        ctx.fillStyle = 'rgba(37,99,235,0.10)';
        ctx.beginPath(); ctx.roundRect(iconBoxX, iconBoxY, iconBoxSize, iconBoxSize, 28); ctx.fill();
        ctx.strokeStyle = 'rgba(37,99,235,0.2)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(iconBoxX, iconBoxY, iconBoxSize, iconBoxSize, 28); ctx.stroke();
        // Draw icon letter
        const iconChar = (slide.icon || '★').replace(/[\u{1F000}-\u{1FFFF}]/gu, '★').charAt(0);
        ctx.fillStyle = accent;
        ctx.font = 'bold 72px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(iconChar, CX, iconBoxY + 100);

        // ── Title (centered, bold dark navy) ──────────────────────────
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 70px sans-serif';
        ctx.textAlign = 'center';
        // Centered word-wrap
        const titleWords = String(slide.title || `Slide ${i+1}`).split(' ');
        let tLine = '', tY = 360, tLineH = 84;
        for (const word of titleWords) {
          const test = tLine ? tLine + ' ' + word : word;
          if (ctx.measureText(test).width > WIDTH - 300 && tLine) {
            ctx.fillText(tLine, CX, tY); tLine = word; tY += tLineH;
          } else { tLine = test; }
        }
        if (tLine) ctx.fillText(tLine, CX, tY);
        tY += tLineH;

        // ── Accent bar (centered) ───────────────────────────────────
        const barW = 120, barH = 8;
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.roundRect(CX - barW/2, tY + 10, barW, barH, 4); ctx.fill();
        tY += 40;

        // ── Body text (centered, slate) ─────────────────────────────
        ctx.fillStyle = '#334155';
        ctx.font = '36px sans-serif';
        ctx.textAlign = 'center';
        const bodyWords = String(slide.text || '').split(' ');
        let bLine = '', bY = tY + 48, bLineH = 52;
        for (const word of bodyWords) {
          const test = bLine ? bLine + ' ' + word : word;
          if (ctx.measureText(test).width > WIDTH - 320 && bLine) {
            ctx.fillText(bLine, CX, bY); bLine = word; bY += bLineH;
          } else { bLine = test; }
        }
        if (bLine) ctx.fillText(bLine, CX, bY);

        // ── Footer ───────────────────────────────────────────────────
        ctx.fillStyle = 'rgba(30,58,138,0.35)';
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('NotebookLLM AI', WIDTH - 50, HEIGHT - 36);

        const imgPath = path.join(tmpDir, `slide_${String(i).padStart(3, '0')}.png`);
        fs.writeFileSync(imgPath, canvas.toBuffer('image/png'));
      }

      // ── 2. Generate full narration audio ─────────────────────────────
      const script = slides.map((s, i) =>
        `Slide ${i + 1}. ${s.title || ''}. ${s.text || ''}`
      ).join('. ');
      const audioFile = path.join(tmpDir, 'narration.mp3');
      await new Promise((resolve, reject) => gtts.save(audioFile, script, (err) => err ? reject(err) : resolve()));

      // ── 3. Encode MP4 with FFmpeg ─────────────────────────────────────
      const imgPattern = path.join(tmpDir, 'slide_%03d.png');
      const outputFile = path.join(tmpDir, 'output.mp4');

      await new Promise((resolve, reject) => {
        ffmpeg()
          .input(imgPattern)
          .inputOptions(['-framerate', `1/${SLIDE_DURATION}`, '-loop', '1'])
          .input(audioFile)
          .outputOptions([
            '-c:v libx264', '-tune stillimage', '-pix_fmt yuv420p',
            '-c:a aac', '-b:a 128k', '-shortest',
            '-vf', 'scale=1920:1080:flags=lanczos,format=yuv420p',
            '-movflags', '+faststart'
          ])
          .output(outputFile)
          .on('end', resolve)
          .on('error', (err) => reject(err))
          .run();
      });

      // ── 4. Stream MP4 to client ───────────────────────────────────────
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="video_${artifact._id}.mp4"`);
      const videoStream = fs.createReadStream(outputFile);
      videoStream.pipe(res);
      videoStream.on('end', () => { try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch(e) {} });
      return;
    }

    // 7. Generic file_url fallback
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
