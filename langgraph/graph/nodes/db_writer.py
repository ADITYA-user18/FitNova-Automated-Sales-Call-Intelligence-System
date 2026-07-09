"""
Database Writer Node
POSTs final analysis to Node.js backend /api/calls/internal/save
Retries with exponential backoff on failure.
"""
import os
import time
import httpx
from graph.state import CallState

NODE_BACKEND_URL = os.getenv("NODE_BACKEND_URL", "http://localhost:5000")


def db_writer(state: CallState) -> CallState:
    call_id = state["call_id"]
    call_type = state.get("call_type", "unknown")
    status = "completed" if call_type == "sales" and not state.get("error") else (
        "ignored" if call_type in ("wrong_number", "internal", "spam", "very_short") else "failed"
    )

    payload = {
        "call_id": call_id,
        "status": status,
        "call_type": call_type,
        "language": state.get("language", "unknown"),
        "duration_seconds": state.get("duration_seconds", 0),
        "transcript": state.get("transcript_segments", []),
        "raw_transcript": state.get("raw_transcript", ""),
        "pii_redacted": state.get("pii_redacted", False),
        "analysis": state.get("analysis", {}),
        "scores": state.get("scores", {}),
        "issues": state.get("issues", []),
        "processing_metadata": {
            "whisperModel": state.get("whisper_model", "base"),
            "llmModel": state.get("llm_model", ""),
            "processingTimeMs": state.get("processing_time_ms", 0),
            "retryCount": state.get("retry_count", 0),
            "errorLog": state.get("error_log", []),
        },
    }

    max_retries = 3
    for attempt in range(max_retries):
        try:
            with httpx.Client(timeout=30) as client:
                resp = client.post(
                    f"{NODE_BACKEND_URL}/api/calls/internal/save",
                    json=payload,
                )
                resp.raise_for_status()
                state["db_call_id"] = call_id
                print(f"[DB] Call {call_id} saved with status={status}")
                return state
        except Exception as e:
            err = f"DB write attempt {attempt + 1} failed: {e}"
            state.setdefault("error_log", []).append(err)
            print(f"[DB] {err}")
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)

    state.setdefault("error_log", []).append("DB write failed after all retries")
    return state
