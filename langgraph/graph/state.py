from typing import TypedDict, Optional, List, Dict, Any

class TranscriptSegment(TypedDict):
    speaker: str   # "advisor" | "customer" | "unknown"
    text: str
    startMs: int
    endMs: int

class CallState(TypedDict):
    # Input
    call_id: str
    file_path: str
    advisor_id: str
    team_id: str
    org_id: str
    source: str

    # Audio Validation
    raw_audio_valid: bool
    duration_seconds: float
    error: Optional[str]

    # Transcription
    transcript_segments: List[TranscriptSegment]
    raw_transcript: str
    language: str

    # Cleaning
    pii_redacted: bool

    # Classification
    call_type: str   # sales | wrong_number | internal | spam | support | very_short

    # LLM Analysis
    analysis: Dict[str, Any]
    scores: Dict[str, Any]
    issues: List[Dict[str, Any]]

    # Processing metadata
    retry_count: int
    processing_time_ms: int
    whisper_model: str
    llm_model: str
    error_log: List[str]

    # Output
    db_call_id: Optional[str]
