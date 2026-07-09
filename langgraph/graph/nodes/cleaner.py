"""
Transcript Cleaning Node
- Removes filler words
- Collapses whitespace
- Redacts PII (phone numbers, emails, Aadhaar, PAN)
"""
import re
from graph.state import CallState

FILLER_WORDS = re.compile(
    r'\b(um+|uh+|hmm+|like|you know|basically|literally|actually|sort of|kind of|i mean)\b',
    re.IGNORECASE,
)

PII_PATTERNS = [
    (re.compile(r'\b[6-9]\d{9}\b'), '[PHONE_REDACTED]'),               # Indian mobile
    (re.compile(r'\b\d{10,12}\b'), '[PHONE_REDACTED]'),                 # landline
    (re.compile(r'[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}'), '[EMAIL_REDACTED]'),
    (re.compile(r'\b\d{4}\s?\d{4}\s?\d{4}\b'), '[AADHAAR_REDACTED]'),  # Aadhaar
    (re.compile(r'\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b'), '[PAN_REDACTED]'),   # PAN
]


def cleaner(state: CallState) -> CallState:
    segments = state.get("transcript_segments", [])
    cleaned_segments = []

    for seg in segments:
        text = seg["text"]
        text = _remove_fillers(text)
        text, redacted = _redact_pii(text)
        cleaned_segments.append({**seg, "text": text.strip()})

    state["transcript_segments"] = cleaned_segments
    state["raw_transcript"] = _build_raw(cleaned_segments)
    state["pii_redacted"] = True
    return state


def _remove_fillers(text: str) -> str:
    cleaned = FILLER_WORDS.sub('', text)
    return re.sub(r'\s+', ' ', cleaned).strip()


def _redact_pii(text: str) -> tuple[str, bool]:
    redacted = False
    for pattern, replacement in PII_PATTERNS:
        new_text = pattern.sub(replacement, text)
        if new_text != text:
            redacted = True
            text = new_text
    return text, redacted


def _build_raw(segments: list) -> str:
    return '\n'.join(f"{s['speaker'].upper()}: {s['text']}" for s in segments if s['text'])
