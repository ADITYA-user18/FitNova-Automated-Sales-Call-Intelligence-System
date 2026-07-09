"""
Audio Validation Node
- Checks file exists, is readable, has valid extension
- Computes duration via faster-whisper audio utils
- Short-circuits pipeline on failure
"""
import os
import time
from graph.state import CallState

SUPPORTED_EXTENSIONS = {'.mp3', '.wav', '.m4a', '.ogg', '.flac'}
MIN_DURATION_S = 0    # Set to 0 for hackathon testing
MAX_DURATION_S = 5400  # > 90 min → still process but flag


def audio_validator(state: CallState) -> CallState:
    file_path = state.get("file_path", "")
    state["error_log"] = state.get("error_log", [])
    state["retry_count"] = state.get("retry_count", 0)

    if not file_path or not os.path.exists(file_path):
        state["raw_audio_valid"] = False
        state["error"] = f"File not found: {file_path}"
        state["call_type"] = "unknown"
        return state

    ext = os.path.splitext(file_path)[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        state["raw_audio_valid"] = False
        state["error"] = f"Unsupported file type: {ext}"
        return state

    file_size = os.path.getsize(file_path)
    if file_size == 0:
        state["raw_audio_valid"] = False
        state["error"] = "Empty audio file"
        return state

    # Quick duration check using wave module for wav, or estimate from size for mp3
    duration = _estimate_duration(file_path, ext, file_size)
    state["duration_seconds"] = duration

    if duration < MIN_DURATION_S:
        state["raw_audio_valid"] = True  # valid but very short
        state["call_type"] = "very_short"
        state["error"] = f"Call too short ({duration:.1f}s < {MIN_DURATION_S}s)"
        return state

    state["raw_audio_valid"] = True
    state["error"] = None
    state["whisper_model"] = "base"
    return state


def _estimate_duration(file_path: str, ext: str, file_size: int) -> float:
    try:
        if ext == '.wav':
            import wave
            with wave.open(file_path, 'rb') as wf:
                frames = wf.getnframes()
                rate = wf.getframerate()
                return frames / float(rate)
        else:
            # Rough estimate: average 128kbps for mp3
            return file_size / (128 * 1024 / 8)
    except Exception:
        return 60.0  # assume 60s if we can't determine
