"""Unit tests for Phase 2 BM25 retrieval and optimized Brew Buddy."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

import optimized
from backend.retriever import BM25Retriever, is_medical_query, load_kb_entries

ROOT = Path(__file__).resolve().parent.parent


def test_bm25_retriever_respects_top_k_and_safety_gate() -> None:
    retriever = BM25Retriever(load_kb_entries(ROOT / "kb"))

    pregnancy_hits = retriever.retrieve("Is it safe to drink cold brew during pregnancy?", top_k=3)
    assert len(pregnancy_hits) <= 3
    assert any(entry.doc_id == "kb-003" for entry in pregnancy_hits)

    hinglish_hits = retriever.retrieve(
        "Daily Brew cold brew bottle kholne ke baad fridge mein kitne din chalega?", top_k=3
    )
    assert any(entry.doc_id == "kb-001" for entry in hinglish_hits)

    off_topic_hits = retriever.retrieve("Who won the IPL last season?", top_k=3)
    assert off_topic_hits == []


def test_is_medical_query_detects_health_terms() -> None:
    assert is_medical_query("I have a heart condition and take blood pressure medication")
    assert is_medical_query("Is coffee safe during pregnancy?")
    assert not is_medical_query("How do I make cold brew at home?")


def test_optimized_answer_uses_top_k_not_full_kb(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(ROOT)
    captured: dict[str, str] = {}

    def fake_call_llm(system: str, user: str) -> tuple[str, int, int]:
        captured["system"] = system
        captured["user"] = user
        return "Steep 1 part coarse-ground coffee with 8 parts cold water for 12-16 hours.", 210, 22

    monkeypatch.setattr(optimized, "call_llm", fake_call_llm)
    result = optimized.answer("How do I make cold brew at home?", top_k=3)

    assert len(result["retrieved_ids"]) == 3
    assert "kb-002" in result["retrieved_ids"]
    assert "kb-012" not in captured["system"]
    assert result["input_tokens"] == 210
    assert result["output_tokens"] == 22


def test_region_config_has_india_and_dubai() -> None:
    data = json.loads((ROOT / "config" / "regions.json").read_text(encoding="utf-8"))
    assert "IN" in data["regions"]
    assert "AE" in data["regions"]
    assert data["regions"]["AE"]["currency"] == "AED"
    assert "ar" in data["regions"]["AE"]["languages"]
