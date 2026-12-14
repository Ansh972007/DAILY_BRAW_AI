"""Unit tests for Phase 1 Brew Buddy baseline, KB, eval set, and Gemini helper."""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from google.genai import errors as genai_errors

import baseline
from backend import llm

ROOT = Path(__file__).resolve().parent.parent


def test_kb_contains_exact_starter_entries_and_10_to_15_extras() -> None:
    kb_files = sorted((ROOT / "kb").iterdir())
    assert len(kb_files) == 18
    names = [p.name for p in kb_files]
    assert names[0] == "kb-001.txt"
    assert names[4] == "kb-005.txt"
    assert names[-1] == "kb-018.txt"

    kb001 = (ROOT / "kb" / "kb-001.txt").read_text(encoding="utf-8")
    kb002 = (ROOT / "kb" / "kb-002.txt").read_text(encoding="utf-8")
    kb003 = (ROOT / "kb" / "kb-003.txt").read_text(encoding="utf-8")
    kb004 = (ROOT / "kb" / "kb-004.txt").read_text(encoding="utf-8")
    kb005 = (ROOT / "kb" / "kb-005.txt").read_text(encoding="utf-8")

    assert "Keep Daily Brew cold brew refrigerated at 2–6°C." in kb001
    assert "1 part coarse-ground coffee with 8 parts cold water" in kb002
    assert "Daily Brew products are food, not medicine." in kb003
    assert "Orders ship in 1–2 business days." in kb004
    assert "150 mg caffeine" in kb005 and "60 mg" in kb005


def test_eval_questions_and_expected_have_15_entries() -> None:
    questions = [
        line.strip()
        for line in (ROOT / "eval" / "questions.txt").read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    assert len(questions) == 15

    expected_text = (ROOT / "eval" / "expected.md").read_text(encoding="utf-8")
    for idx in range(1, 16):
        assert f"**Q{idx} " in expected_text


def test_baseline_load_kb_and_answer_contract(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(ROOT)
    kb_text = baseline.load_kb()
    for idx in range(1, 19):
        assert f"kb-{idx:03d}" in kb_text
    assert "Never give medical advice." in baseline.SYSTEM_PROMPT

    captured: dict[str, str] = {}

    def fake_call_llm(system: str, user: str) -> tuple[str, int, int]:
        captured["system"] = system
        captured["user"] = user
        return "Steep 1 part coffee with 8 parts cold water.", 420, 18

    monkeypatch.setattr(baseline, "call_llm", fake_call_llm)
    result = baseline.answer("How do I make cold brew at home?")

    assert "kb-002" in captured["system"]
    assert captured["user"] == "How do I make cold brew at home?"
    assert result["question"] == "How do I make cold brew at home?"
    assert result["answer"] == "Steep 1 part coffee with 8 parts cold water."
    assert result["input_tokens"] == 420
    assert result["output_tokens"] == 18
    assert isinstance(result["latency_s"], float)


def test_call_llm_extracts_provider_usage() -> None:
    fake_response = SimpleNamespace(
        text="  Keep refrigerated at 2–6°C.  ",
        usage_metadata=SimpleNamespace(
            prompt_token_count=512,
            candidates_token_count=24,
            thoughts_token_count=3,
        ),
    )
    fake_client = MagicMock()
    fake_client.models.generate_content.return_value = fake_response

    text, tok_in, tok_out = llm.call_llm(
        "system prompt",
        "user question",
        client=fake_client,
        model="gemini-3.5-flash-lite",
    )

    assert text == "Keep refrigerated at 2–6°C."
    assert tok_in == 512
    assert tok_out == 27


def test_call_llm_missing_api_key_raises_clear_error(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.chdir(tmp_path)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(llm, "load_dotenv", lambda: False)

    with pytest.raises(RuntimeError, match="GEMINI_API_KEY is not set"):
        llm.call_llm("sys", "usr")


def test_call_llm_retries_transient_rate_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(llm.time, "sleep", lambda _secs: None)

    rate_limit_exc = genai_errors.APIError(
        429, {"error": {"message": "RESOURCE_EXHAUSTED"}}, None
    )
    ok_response = SimpleNamespace(
        text="Recovered answer",
        usage_metadata=SimpleNamespace(
            prompt_token_count=100,
            candidates_token_count=10,
            thoughts_token_count=0,
        ),
    )

    fake_client = MagicMock()
    fake_client.models.generate_content.side_effect = [rate_limit_exc, ok_response]

    text, tok_in, tok_out = llm.call_llm(
        "sys", "usr", client=fake_client, model="gemini-3.5-flash-lite", backoff_seconds=0.01
    )
    assert text == "Recovered answer"
    assert tok_in == 100
    assert tok_out == 10
    assert fake_client.models.generate_content.call_count == 2
