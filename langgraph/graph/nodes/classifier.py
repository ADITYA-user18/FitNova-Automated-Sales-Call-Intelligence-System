"""
Sales Call Classifier Node
Determines call type without an LLM call (saves cost).
Uses keyword rules on the raw transcript.
Types: sales | wrong_number | internal | spam | support | very_short
"""
import re
from graph.state import CallState

WRONG_NUMBER_PATTERNS = re.compile(
    r'\b(wrong number|galat number|wrong call|not interested, wrong)\b',
    re.IGNORECASE,
)
INTERNAL_PATTERNS = re.compile(
    r'\b(team meeting|standup|internal|this is (hr|finance|ops|operations)|payroll|invoice review)\b',
    re.IGNORECASE,
)
SPAM_PATTERNS = re.compile(
    r'\b(free prize|lottery winner|bank account verify|OTP|you have won)\b',
    re.IGNORECASE,
)
SUPPORT_PATTERNS = re.compile(
    r'\b(refund|cancel my|cancel subscription|technical issue|not working|complaint|help with)\b',
    re.IGNORECASE,
)
MIN_SALES_WORDS = 0  # Set to 0 for hackathon testing so all files get analyzed


def classifier(state: CallState) -> CallState:
    # Already flagged as very_short
    if state.get("call_type") == "very_short":
        return state

    raw = state.get("raw_transcript", "")
    word_count = len(raw.split())

    if word_count < MIN_SALES_WORDS:
        state["call_type"] = "very_short"
        return state

    if WRONG_NUMBER_PATTERNS.search(raw):
        state["call_type"] = "wrong_number"
        return state

    if INTERNAL_PATTERNS.search(raw):
        state["call_type"] = "internal"
        return state

    if SPAM_PATTERNS.search(raw):
        state["call_type"] = "spam"
        return state

    if SUPPORT_PATTERNS.search(raw):
        state["call_type"] = "support"
        return state

    # Default: assume it's a sales call
    state["call_type"] = "sales"
    return state
