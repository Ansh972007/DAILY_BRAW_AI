"""Shared Gemini LLM helper for Brew Buddy."""

from __future__ import annotations

import os
import time
from typing import Any

from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash-lite"


def get_model_name() -> str:
    """Return the configured Gemini model ID from the environment."""
    load_dotenv()
    model = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip()
    return model or DEFAULT_GEMINI_MODEL


def _extract_usage(response: Any) -> tuple[int, int]:
    """Extract provider-reported (input_tokens, output_tokens) from a response."""
    usage = getattr(response, "usage_metadata", None)
    if usage is None:
        return 0, 0

    input_tokens = int(getattr(usage, "prompt_token_count", 0) or 0)
    candidates_tokens = int(getattr(usage, "candidates_token_count", 0) or 0)
    thoughts_tokens = int(getattr(usage, "thoughts_token_count", 0) or 0)
    return input_tokens, candidates_tokens + thoughts_tokens


def _is_retryable_error(exc: Exception) -> bool:
    """Return True when a Gemini API error is likely a transient rate limit or 5xx."""
    code = getattr(exc, "code", None)
    if code in {429, 500, 502, 503, 504}:
        return True
    message = str(exc).lower()
    return "429" in message or "resource_exhausted" in message or "rate" in message


def call_llm(
    system: str,
    user: str,
    *,
    client: Any | None = None,
    model: str | None = None,
    max_retries: int = 3,
    backoff_seconds: float = 2.0,
) -> tuple[str, int, int]:
    """Call Gemini and return (answer_text, input_tokens, output_tokens).

    Uses provider-reported usage_metadata token counts. Retries transient
    rate-limit or 5xx responses with exponential backoff.
    """
    load_dotenv()
    selected_model = model or get_model_name()

    if client is None:
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise RuntimeError(
                "GEMINI_API_KEY is not set. Copy .env.example to .env and add your key."
            )
        client = genai.Client(api_key=api_key)

    config = types.GenerateContentConfig(system_instruction=system)
    last_error: Exception | None = None

    for attempt in range(max_retries + 1):
        try:
            response = client.models.generate_content(
                model=selected_model,
                contents=user,
                config=config,
            )
            answer_text = (getattr(response, "text", None) or "").strip()
            input_tokens, output_tokens = _extract_usage(response)
            return answer_text, input_tokens, output_tokens
        except genai_errors.APIError as exc:
            last_error = exc
            if attempt >= max_retries or not _is_retryable_error(exc):
                raise
            time.sleep(backoff_seconds * (2**attempt))

    assert last_error is not None
    raise last_error
