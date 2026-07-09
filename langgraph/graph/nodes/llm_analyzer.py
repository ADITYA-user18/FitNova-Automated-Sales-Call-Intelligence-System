"""
LLM Analysis Node — ONE Groq call per transcript
Returns structured JSON with scores, issues, summary, strengths, weaknesses, coaching.
Validates that quoted_text is a verbatim substring to prevent hallucination.
"""
import json
import os
import re
import time
from langchain_groq import ChatGroq
from graph.state import CallState

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
LLM_MODEL = "llama-3.3-70b-versatile"

ANALYSIS_PROMPT = """You are a sales call quality analyst for FitNova, a fitness coaching platform in India.
Analyze the following sales call transcript and return ONLY a single valid JSON object.
No markdown fences, no explanation, no text outside the JSON.

TRANSCRIPT:
{transcript}

CALL METADATA:
- Duration: {duration}s
- Language: {language}
- Advisor ID: {advisor_id}

Return this EXACT JSON structure:

{{
  "classification": "sales",
  "confidence": 0.0,
  "summary": "2-3 sentence summary of the call",
  "strengths": ["specific strength with evidence from transcript"],
  "weaknesses": ["specific weakness with evidence from transcript"],
  "coaching_suggestions": ["actionable tip grounded in the transcript"],
  "scores": {{
    "needs_discovery": {{"score": 1, "explanation": "..."}},
    "rapport": {{"score": 1, "explanation": "..."}},
    "product_knowledge": {{"score": 1, "explanation": "..."}},
    "objection_handling": {{"score": 1, "explanation": "..."}},
    "compliance": {{"score": 1, "explanation": "..."}},
    "trial_booking": {{"score": 1, "explanation": "..."}},
    "closing": {{"score": 1, "explanation": "..."}},
    "overall": 1.0
  }},
  "issues": [
    {{
      "type": "IssueType",
      "severity": "high",
      "timestamp_ms": 0,
      "quoted_text": "exact verbatim substring from transcript",
      "reason": "why this is flagged"
    }}
  ]
}}

VALID ISSUE TYPES (use exactly these strings):
NoNeedsDiscovery, PressureSelling, PriceBeforeValue, FalsePromise,
TalkingOverCustomer, MissingTrialBooking, UndisclosedCost,
ComplianceRisk, PoorObjectionHandling, WeakClosing

SCORING WEIGHTS (use these for overall):
needs_discovery*0.20 + rapport*0.10 + product_knowledge*0.15 +
objection_handling*0.15 + compliance*0.15 + trial_booking*0.15 + closing*0.10

STRICT RULES:
1. NEVER invent issues not clearly supported by transcript text
2. quoted_text MUST be a verbatim substring of the transcript
3. Only flag issues you are highly confident about (confidence > 0.8)
4. If the call is excellent, issues array must be empty []
5. All scores are integers 1-10
6. overall is a float rounded to 1 decimal place
7. If language is mixed (Hinglish), still analyze normally"""

VALID_ISSUE_TYPES = {
    'NoNeedsDiscovery', 'PressureSelling', 'PriceBeforeValue',
    'FalsePromise', 'TalkingOverCustomer', 'MissingTrialBooking',
    'UndisclosedCost', 'ComplianceRisk', 'PoorObjectionHandling', 'WeakClosing',
}


def llm_analyzer(state: CallState) -> CallState:
    raw_transcript = state.get("raw_transcript", "")
    duration = state.get("duration_seconds", 0)
    language = state.get("language", "en")
    advisor_id = state.get("advisor_id", "unknown")

    llm = ChatGroq(
        model=LLM_MODEL,
        temperature=0.1,  # low temp for consistent structured output
        api_key=GROQ_API_KEY,
    )

    prompt = ANALYSIS_PROMPT.format(
        transcript=raw_transcript[:8000],  # Groq context limit safety
        duration=int(duration),
        language=language,
        advisor_id=advisor_id,
    )

    max_retries = 3
    state["error_log"] = state.get("error_log", [])

    for attempt in range(max_retries):
        try:
            response = llm.invoke(prompt)
            content = response.content.strip()

            # Strip markdown fences if model still wraps in them
            content = re.sub(r'^```(?:json)?', '', content).strip()
            content = re.sub(r'```$', '', content).strip()

            data = json.loads(content)
            data = _validate_and_clean(data, raw_transcript)

            state["analysis"] = {
                "summary": data.get("summary", ""),
                "strengths": data.get("strengths", []),
                "weaknesses": data.get("weaknesses", []),
                "coachingSuggestions": data.get("coaching_suggestions", []),
                "confidence": data.get("confidence", 0.0),
            }

            scores_raw = data.get("scores", {})
            state["scores"] = {
                "needsDiscovery": scores_raw.get("needs_discovery", {"score": 5, "explanation": ""}),
                "rapport": scores_raw.get("rapport", {"score": 5, "explanation": ""}),
                "productKnowledge": scores_raw.get("product_knowledge", {"score": 5, "explanation": ""}),
                "objectionHandling": scores_raw.get("objection_handling", {"score": 5, "explanation": ""}),
                "compliance": scores_raw.get("compliance", {"score": 5, "explanation": ""}),
                "trialBooking": scores_raw.get("trial_booking", {"score": 5, "explanation": ""}),
                "closing": scores_raw.get("closing", {"score": 5, "explanation": ""}),
                "overall": scores_raw.get("overall", 5.0),
            }

            state["issues"] = _map_issues(data.get("issues", []))
            state["llm_model"] = LLM_MODEL
            return state

        except json.JSONDecodeError as e:
            err = f"LLM JSON parse failed (attempt {attempt + 1}): {e}"
            state["error_log"].append(err)
            print(f"[LLM] {err}")
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)
        except Exception as e:
            err = f"LLM call failed (attempt {attempt + 1}): {e}"
            state["error_log"].append(err)
            print(f"[LLM] {err}")
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)

    # Fallback after all retries
    state["analysis"] = {"summary": "", "strengths": [], "weaknesses": [], "coachingSuggestions": [], "confidence": 0, "error": "LLM analysis failed after max retries"}
    state["scores"] = {"overall": 0}
    state["issues"] = []
    state["error_log"].append("LLM analysis failed — stored with error flag")
    return state


def _validate_and_clean(data: dict, raw_transcript: str) -> dict:
    """Remove issues whose quoted_text is not in the transcript (hallucination check)."""
    cleaned_issues = []
    for issue in data.get("issues", []):
        quoted = issue.get("quoted_text", "")
        issue_type = issue.get("type", "")

        # Hallucination guard: quoted text must appear in transcript
        if quoted and quoted not in raw_transcript:
            print(f"[LLM] Hallucinated issue removed: '{quoted[:50]}...'")
            continue

        # Type guard: must be a valid issue type
        if issue_type not in VALID_ISSUE_TYPES:
            print(f"[LLM] Invalid issue type removed: {issue_type}")
            continue

        cleaned_issues.append(issue)

    data["issues"] = cleaned_issues
    return data


def _map_issues(raw_issues: list) -> list:
    mapped = []
    for i in raw_issues:
        mapped.append({
            "type": i.get("type", ""),
            "severity": i.get("severity", "medium"),
            "timestampMs": i.get("timestamp_ms", 0),
            "quotedText": i.get("quoted_text", ""),
            "reason": i.get("reason", ""),
            "disputed": False,
            "disputeStatus": "none",
        })
    return mapped
