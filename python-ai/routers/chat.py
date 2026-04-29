from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from services.ai_service import chat_with_context

router = APIRouter()


class ChatRequest(BaseModel):
    content: str
    question: str


@router.post("/chat")
async def chat(req: ChatRequest):
    try:
        if not req.content.strip():
            return JSONResponse(status_code=400, content={"error": "Content is required"})
        if not req.question.strip():
            return JSONResponse(status_code=400, content={"error": "Question is required"})
        result = chat_with_context(req.content, req.question)
        return result
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})
