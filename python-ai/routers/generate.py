from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
import os
import uuid
import json
import traceback

router = APIRouter()

STORAGE_PATH = os.environ.get("STORAGE_PATH", "../storage")
os.makedirs(STORAGE_PATH, exist_ok=True)


class GenerateRequest(BaseModel):
    content: str
    notebook_id: Optional[str] = None


class SummaryRequest(BaseModel):
    content: str


def save_json(data, prefix: str) -> str:
    """Save data to JSON file in storage, return file URL."""
    file_name = f"{prefix}_{uuid.uuid4().hex[:8]}.json"
    file_path = os.path.join(STORAGE_PATH, file_name)
    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    return f"/storage/{file_name}"


@router.post("/summary")
async def generate_summary(req: SummaryRequest):
    try:
        from services.ai_service import generate_summary as ai_summary
        if not req.content or not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "Content is empty. Add sources to the notebook first."})
        summary = ai_summary(req.content)
        return {"summary": summary}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/summary failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/quiz")
async def generate_quiz(req: GenerateRequest):
    try:
        from services.ai_service import generate_quiz as ai_quiz
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_quiz(req.content)
        file_url = save_json(result, "quiz")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/quiz failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/flashcards")
async def generate_flashcards(req: GenerateRequest):
    try:
        from services.ai_service import generate_flashcards as ai_flashcards
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_flashcards(req.content)
        file_url = save_json(result, "flashcards")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/flashcards failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/mindmap")
async def generate_mindmap(req: GenerateRequest):
    try:
        from services.ai_service import generate_mindmap as ai_mindmap
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_mindmap(req.content)
        file_url = save_json(result, "mindmap")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/mindmap failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/report")
async def generate_report(req: GenerateRequest):
    try:
        from services.ai_service import generate_report as ai_report
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_report(req.content)
        file_url = save_json(result, "report")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/report failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/infographic")
async def generate_infographic(req: GenerateRequest):
    try:
        from services.ai_service import generate_infographic as ai_infographic
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_infographic(req.content)
        file_url = save_json(result, "infographic")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/infographic failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/table")
async def generate_table(req: GenerateRequest):
    try:
        from services.ai_service import generate_table as ai_table
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_table(req.content)
        file_url = save_json(result, "table")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/table failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/ppt")
async def generate_ppt(req: GenerateRequest):
    try:
        from pptx import Presentation
        from pptx.util import Inches, Pt
        from services.ai_service import safe_generate, extract_json
        from services.chunker import chunk_text

        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})

        chunks = chunk_text(req.content)
        context = "\n\n".join(chunks[:6])[:5000]

        prompt = f"""Create a 5-slide presentation outline based on this content.

Content:
{context}

Return ONLY valid JSON - no markdown, no explanation:
{{
  "title": "Presentation Title",
  "slides": [
    {{"title": "Slide Title", "bullets": ["Point 1", "Point 2", "Point 3"]}}
  ]
}}"""

        raw = safe_generate(prompt)
        slide_data = extract_json(raw)

        prs = Presentation()
        prs.slide_width = Inches(13.33)
        prs.slide_height = Inches(7.5)

        # Title slide
        title_layout = prs.slide_layouts[0]
        slide = prs.slides.add_slide(title_layout)
        slide.shapes.title.text = slide_data.get("title", "Presentation")
        if len(slide.placeholders) > 1:
            slide.placeholders[1].text = "Generated by NotebookLM AI"

        # Content slides
        content_layout = prs.slide_layouts[1]
        for s in slide_data.get("slides", []):
            slide = prs.slides.add_slide(content_layout)
            slide.shapes.title.text = s.get("title", "")
            if len(slide.placeholders) > 1:
                tf = slide.placeholders[1].text_frame
                tf.clear()
                for bullet in s.get("bullets", []):
                    p = tf.add_paragraph()
                    p.text = str(bullet)
                    p.level = 0

        file_name = f"slides_{uuid.uuid4().hex[:8]}.pptx"
        file_path = os.path.join(STORAGE_PATH, file_name)
        prs.save(file_path)

        return {"content_json": slide_data, "file_url": f"/storage/{file_name}"}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/ppt failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/audio")
async def generate_audio(req: GenerateRequest):
    try:
        from gtts import gTTS
        from services.ai_service import generate_summary as ai_summary

        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})

        summary = ai_summary(req.content)
        spoken_text = "Welcome to NotebookLM AI. Here is a summary of your notebook. " + summary

        file_name = f"audio_{uuid.uuid4().hex[:8]}.mp3"
        file_path = os.path.join(STORAGE_PATH, file_name)
        tts = gTTS(text=spoken_text, lang="en", slow=False)
        tts.save(file_path)

        return {"content_json": {"summary": summary, "duration_hint": "~1-2 minutes"}, "file_url": f"/storage/{file_name}"}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/audio failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})


@router.post("/video")
async def generate_video_route(req: GenerateRequest):
    try:
        from services.ai_service import generate_video as ai_video
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "No content available"})
        result = ai_video(req.content)
        file_url = save_json(result, "video")
        return {"content_json": result, "file_url": file_url}
    except Exception as e:
        tb = traceback.format_exc()
        print(f"[ERROR] /generate/video failed:\n{tb}")
        return JSONResponse(status_code=500, content={"error": str(e)})
