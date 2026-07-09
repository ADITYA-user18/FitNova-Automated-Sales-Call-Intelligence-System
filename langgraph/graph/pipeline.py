"""
LangGraph Pipeline Definition
8-node state machine orchestrating the full call processing pipeline.
"""
import time
from langgraph.graph import StateGraph, END
from graph.state import CallState
from graph.nodes.audio_validator import audio_validator
from graph.nodes.speech_to_text import speech_to_text
from graph.nodes.diarizer import diarizer
from graph.nodes.cleaner import cleaner
from graph.nodes.classifier import classifier
from graph.nodes.llm_analyzer import llm_analyzer
from graph.nodes.db_writer import db_writer


def _should_continue_after_validation(state: CallState) -> str:
    """Stop pipeline if audio is invalid."""
    if not state.get("raw_audio_valid"):
        return "store_error"
    if state.get("call_type") == "very_short":
        return "store_ignored"
    return "transcribe"


def _should_analyze(state: CallState) -> str:
    """Only run LLM on sales calls."""
    call_type = state.get("call_type", "unknown")
    if call_type == "sales":
        return "analyze"
    return "store_ignored"


def _add_timing(state: CallState) -> CallState:
    """Track end-to-end processing time."""
    start = state.get("_start_time", time.time())
    state["processing_time_ms"] = int((time.time() - start) * 1000)
    return state


def build_graph() -> StateGraph:
    graph = StateGraph(CallState)

    # Add all nodes
    graph.add_node("validate_audio", audio_validator)
    graph.add_node("transcribe", speech_to_text)
    graph.add_node("diarize", diarizer)
    graph.add_node("clean", cleaner)
    graph.add_node("classify", classifier)
    graph.add_node("analyze", llm_analyzer)
    graph.add_node("store_result", db_writer)
    graph.add_node("store_ignored", db_writer)   # same writer, different state
    graph.add_node("store_error", db_writer)

    # Entry point
    graph.set_entry_point("validate_audio")

    # Conditional routing after validation
    graph.add_conditional_edges(
        "validate_audio",
        _should_continue_after_validation,
        {
            "transcribe": "transcribe",
            "store_ignored": "store_ignored",
            "store_error": "store_error",
        },
    )

    # Linear STT → diarize → clean → classify
    graph.add_edge("transcribe", "diarize")
    graph.add_edge("diarize", "clean")
    graph.add_edge("clean", "classify")

    # Conditional: sales call goes to LLM, others go to store_ignored
    graph.add_conditional_edges(
        "classify",
        _should_analyze,
        {
            "analyze": "analyze",
            "store_ignored": "store_ignored",
        },
    )

    # LLM → store
    graph.add_edge("analyze", "store_result")

    # All terminal nodes go to END
    graph.add_edge("store_result", END)
    graph.add_edge("store_ignored", END)
    graph.add_edge("store_error", END)

    return graph.compile()


# Singleton compiled graph
_compiled_graph = None


def get_pipeline():
    global _compiled_graph
    if _compiled_graph is None:
        _compiled_graph = build_graph()
    return _compiled_graph
