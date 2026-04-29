from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import JSONResponse
import shutil, os, tempfile
from services.extractor import extract_pdf, extract_url, extract_youtube

router = APIRouter()


@router.post("/source")
async def process_source(
    type: str = Form(...),
    file: UploadFile = File(None),
    url: str = Form(None),
    content: str = Form(None)
):
    try:
        if type == "pdf":
            if not file:
                return JSONResponse(status_code=400, content={"error": "File is required for PDF type"})
            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
                shutil.copyfileobj(file.file, tmp)
                tmp_path = tmp.name
            try:
                result = extract_pdf(tmp_path)
            finally:
                os.unlink(tmp_path)
            return result

        elif type == "url":
            if not url:
                return JSONResponse(status_code=400, content={"error": "URL is required"})
            return extract_url(url)

        elif type == "youtube":
            if not url:
                return JSONResponse(status_code=400, content={"error": "URL is required"})
            return extract_youtube(url)

        elif type == "text":
            return {
                "content": content or "",
                "metadata": {"source": "text"},
                "title": "Text Note"
            }
        else:
            return JSONResponse(status_code=400, content={"error": f"Unknown type: {type}"})

    except ValueError as e:
        return JSONResponse(status_code=400, content={"error": str(e)})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})
