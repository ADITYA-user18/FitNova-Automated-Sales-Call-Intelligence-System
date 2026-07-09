"""
Speaker Diarization Node
Strategy: Heuristic energy-based diarization
- Advisor speaks first (always true in outbound sales calls)
- Alternate speaker label on significant pauses (>1.5s) or short utterances
- Fallback: if mono, label longest contiguous speaker as advisor

Note: pyannote/speaker-diarization requires GPU + HuggingFace auth.
This heuristic works well for structured sales calls (advisor calls customer).
Label in README as "estimated" for transparency.
"""
import os
import json
import re
from langchain_groq import ChatGroq
from graph.state import CallState

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

def diarizer(state: CallState) -> CallState:
    segments = state.get("transcript_segments", [])
    if not segments:
        return state

    # Build a numbered transcript for the LLM
    text_lines = []
    for i, seg in enumerate(segments):
        text_lines.append(f"[{i}] {seg['text']}")
        
    prompt = f"""You are an expert speaker diarization assistant analyzing a FitNova fitness sales call transcript.

CONTEXT:
- This is an OUTBOUND sales call from a FitNova tele-advisor to a potential customer.
- There are EXACTLY TWO speakers: "advisor" (FitNova employee) and "customer" (potential buyer).

RULES TO IDENTIFY SPEAKERS:
ADVISOR typically says:
- Introduces themselves or the company ("I am Priya from FitNova...")
- Describes programs, features, prices ("We have a coaching program for...")
- Makes claims or promises ("You will lose 15kg...", "guaranteed results...")
- Applies pressure ("If you don't pay now...", "offer expires today...")
- Asks discovery questions ("What are your fitness goals?")

CUSTOMER typically says:
- Confirms their identity ("Yes, this is Rahul")
- Asks questions about the product ("What is it about?", "How much does it cost?")
- Shows hesitation or objections ("I need time to think", "That's expensive")
- Shows interest or doubt ("That sounds too good to be true", "Are you sure?")
- Agrees or declines ("Okay, I will think about it", "I am not comfortable")

TRANSCRIPT (numbered segments):
{chr(10).join(text_lines)}

Return ONLY a valid JSON object mapping each segment number (as a string key) to either "advisor" or "customer".
Example format: {{"0": "advisor", "1": "customer", "2": "advisor"}}
No markdown, no explanation, just the JSON."""
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.1, api_key=GROQ_API_KEY)
        response = llm.invoke(prompt)
        content = response.content.strip()
        content = re.sub(r'^```(?:json)?', '', content).strip()
        content = re.sub(r'```$', '', content).strip()
        
        mapping = json.loads(content)
        
        # Apply the intelligent mapping
        for i, seg in enumerate(segments):
            assigned = mapping.get(str(i), "advisor")
            seg["speaker"] = assigned.lower()
            
        state["transcript_segments"] = segments
        print(f"[Diarizer] Smart LLM Diarization applied for {len(segments)} segments.")
        
    except Exception as e:
        print(f"[Diarizer] LLM mapping failed ({e}), falling back to heuristic...")
        state["transcript_segments"] = _heuristic_diarize(segments)

    return state

def _heuristic_diarize(segments: list) -> list:
    labeled = []
    current_speaker = "advisor"
    prev_end_ms = 0
    for i, seg in enumerate(segments):
        gap_ms = seg["startMs"] - prev_end_ms
        if gap_ms > 1500 and i > 0:
            current_speaker = "customer" if current_speaker == "advisor" else "advisor"
        labeled.append({**seg, "speaker": current_speaker})
        prev_end_ms = seg["endMs"]
    return labeled
