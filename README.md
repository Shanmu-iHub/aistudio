# 📓 NotebookLM AI Platform

A full-stack AI-powered notebook platform — create notebooks, add sources (PDF, URL, YouTube, Text), chat with AI, and generate artifacts.

---

## 🏗️ Architecture

```
Frontend (React+Vite+Tailwind) :5173
    ↓ REST API
Backend (Node.js+Express+MongoDB) :3001
    ↓ HTTP
Python AI (FastAPI+Gemini) :8000

MCP Server (Tool Layer) :3002
Storage: ./storage/
```

---

## ⚡ Quick Start

### Step 1 — Add Your Gemini API Key

Edit `python-ai/.env`:
```
GEMINI_API_KEY=your_actual_key_here
```

Get a key at: https://makersuite.google.com/app/apikey

### Step 2 — Install & Run Python AI

```powershell
cd python-ai
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Step 3 — Install & Run Backend

```powershell
cd backend
npm install
node server.js
```

### Step 4 — Install & Run Frontend

```powershell
cd frontend
npm install
npm run dev
```

### Step 5 (Optional) — Run MCP Server

```powershell
cd mcp-server
npm install
node server.js
```

---

## 🌐 URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3001 |
| Python AI | http://localhost:8000 |
| MCP Server | http://localhost:3002 |
| API Health | http://localhost:3001/health |
| AI Health | http://localhost:8000/health |

---

## 📦 Features

### Sources
- ✅ Upload PDF (text extraction via pypdf)
- ✅ Add URL (web scraping via BeautifulSoup)
- ✅ Add YouTube (transcript via youtube-transcript-api)
- ✅ Add raw text

### AI (Gemini 1.5 Flash)
- ✅ RAG-based Q&A (TF-IDF retrieval, top-5 chunks)
- ✅ Auto-generate notebook summary
- ✅ Quiz generation (5 MCQ with explanations)
- ✅ Flashcards (8 question/answer pairs)
- ✅ Mindmap (topic + nodes JSON)
- ✅ Slides (PPTX via python-pptx)
- ✅ Audio summary (MP3 via gTTS)
- ✅ Report (executive summary + analysis)
- ✅ Infographic data
- ✅ Structured data table

### Task System
- ✅ Async generation with status polling (every 3s)
- ✅ Task states: pending → running → completed/failed
- ✅ Download any generated artifact

---

## 📁 Folder Structure

```
notebookllm/
├── backend/
│   ├── models/          — Mongoose models
│   ├── routes/          — Express routes
│   ├── services/        — pythonAI client, taskWorker
│   ├── middleware/       — multer upload
│   └── server.js
├── python-ai/
│   ├── routers/         — FastAPI routers
│   ├── services/        — AI, chunker, extractor
│   └── main.py
├── mcp-server/
│   └── server.js        — MCP tool layer
├── frontend/
│   └── src/
│       ├── pages/       — Dashboard, NotebookView
│       └── api/         — API client
└── storage/             — Generated files
```

---

## 🔧 MongoDB

Make sure MongoDB is running:
```powershell
mongod --dbpath C:\data\db
```

Database: `notebookllm` (auto-created)
# aistudio
