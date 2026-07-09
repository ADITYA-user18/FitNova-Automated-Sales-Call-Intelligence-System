"""
Speech-to-Text Node using Faster Whisper
- Produces word-level segments with timestamps
- Detects language automatically
- Retries up to 3 times on failure
"""
import time
from faster_whisper import WhisperModel
from graph.state import CallState

_model: WhisperModel = None


def _get_model(model_size: str = "base") -> WhisperModel:
    global _model
    if _model is None:
        print(f"[STT] Loading Faster Whisper model: {model_size}")
        _model = WhisperModel(model_size, device="cpu", compute_type="int8")
        print("[STT] Model loaded.")
    return _model


def speech_to_text(state: CallState) -> CallState:
    if not state.get("raw_audio_valid"):
        return state

    file_path = state["file_path"]
    model_size = state.get("whisper_model", "base")
    max_retries = 3
    state["error_log"] = state.get("error_log", [])

    for attempt in range(max_retries):
        try:
            model = _get_model(model_size)
            segments, info = model.transcribe(
                file_path,
                beam_size=5,
                word_timestamps=True,
                vad_filter=True,
                vad_parameters=dict(min_silence_duration_ms=500),
            )

            raw_parts = []
            segment_list = []

            for seg in segments:
                text = seg.text.strip()
                if not text:
                    continue
                raw_parts.append(text)
                segment_list.append({
                    "speaker": "unknown",          # will be filled by diarizer
                    "text": text,
                    "startMs": int(seg.start * 1000),
                    "endMs": int(seg.end * 1000),
                })

            state["transcript_segments"] = segment_list
            state["raw_transcript"] = " ".join(raw_parts)
            state["language"] = _map_language(info.language)
            state["duration_seconds"] = info.duration

            if not raw_parts:
                state["error"] = "Whisper produced empty transcript"
                state["call_type"] = "very_short"

            return state

        except Exception as e:
            err_msg = f"Whisper attempt {attempt + 1} failed: {str(e)}"
            state["error_log"].append(err_msg)
            print(f"[STT] {err_msg}")
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)

    state["error"] = "Speech-to-text failed after max retries"
    state["raw_audio_valid"] = False
    return state


def _map_language(lang_code: str) -> str:
    mapping = {"en": "en", "hi": "hi"}
    if lang_code in mapping:
        return mapping[lang_code]
    if lang_code in ("hinglish", "mixed"):
        return "mixed"
    return "en"  # default fallback
