"""
FastAPI wrapper for the LangGraph pipeline.
Exposes POST /analyze endpoint called by Node.js backend.
"""
import time
import os
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from graph.pipeline import get_pipeline

app = FastAPI(title="FitNova LangGraph Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    call_id: str
    file_path: str
    advisor_id: str
    team_id: str
    org_id: str
    source: str = "upload"


@app.get("/health")
def health():
    return {"status": "ok", "service": "langgraph"}


@app.post("/analyze")
async def analyze(req: AnalyzeRequest):
    pipeline = get_pipeline()

    initial_state = {
        "call_id": req.call_id,
        "file_path": req.file_path,
        "advisor_id": req.advisor_id,
        "team_id": req.team_id,
        "org_id": req.org_id,
        "source": req.source,
        "raw_audio_valid": False,
        "duration_seconds": 0.0,
        "error": None,
        "transcript_segments": [],
        "raw_transcript": "",
        "language": "unknown",
        "pii_redacted": False,
        "call_type": "unknown",
        "analysis": {},
        "scores": {},
        "issues": [],
        "retry_count": 0,
        "processing_time_ms": 0,
        "whisper_model": "base",
        "llm_model": "",
        "error_log": [],
        "db_call_id": None,
        "_start_time": time.time(),
    }

    try:
        result = pipeline.invoke(initial_state)
        return {
            "success": True,
            "call_id": req.call_id,
            "call_type": result.get("call_type"),
            "status": "completed" if result.get("call_type") == "sales" else "ignored",
            "processing_time_ms": result.get("processing_time_ms", 0),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
