from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

load_dotenv()

STORAGE_PATH = os.environ.get("STORAGE_PATH", "../storage")
os.makedirs(STORAGE_PATH, exist_ok=True)

app = FastAPI(title="NotebookLM AI Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routers import source, chat, generate, extras

from fastapi.staticfiles import StaticFiles

app.mount("/storage", StaticFiles(directory=STORAGE_PATH), name="storage")

app.include_router(source.router, prefix="/process", tags=["Source Processing"])
app.include_router(chat.router, tags=["Chat"])
app.include_router(generate.router, prefix="/generate", tags=["Generation"])
app.include_router(extras.router, prefix="/extras", tags=["Extras"])



@app.get("/health")
def health():
    return {"status": "ok", "service": "NotebookLM AI Engine"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))
