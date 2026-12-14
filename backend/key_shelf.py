"""Key Shelf and async model failover manager (fast/strong/backup tiers, timeout & circuit breaker)."""

from __future__ import annotations

import asyncio
import os
import time
from dataclasses import dataclass
from typing import Any

import httpx
from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from backend.llm import _extract_usage


@dataclass(frozen=True)
class ModelSlot:
    """Single configured provider/model candidate on the Key Shelf."""

    name: str
    provider: str  # "gemini" | "openai" | "groq" | "openrouter"
    model_id: str
    tier: str  # "fast" | "strong" | "backup"
    timeout_s: float


class KeyShelf:
    """Manages configured model slots, timeouts, circuit breakers, and cross-model failover."""

    def __init__(self, cooldown_seconds: float = 60.0) -> None:
        load_dotenv()
        self.cooldown_seconds = cooldown_seconds
        self._unhealthy_until: dict[str, float] = {}
        self._gemini_client: genai.Client | None = None
        self._slots = self._discover_slots()

    def _discover_slots(self) -> list[ModelSlot]:
        slots: list[ModelSlot] = []
        gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
        primary_gemini = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
        strong_gemini = os.getenv("GEMINI_STRONG_MODEL", "gemini-3.5-flash").strip()

        if gemini_key:
            self._gemini_client = genai.Client(api_key=gemini_key)
            slots.append(
                ModelSlot(
                    name="gemini-fast",
                    provider="gemini",
                    model_id=primary_gemini,
                    tier="fast",
                    timeout_s=float(os.getenv("LLM_FAST_TIMEOUT_S", "5.0")),
                )
            )
            if strong_gemini and strong_gemini != primary_gemini:
                slots.append(
                    ModelSlot(
                        name="gemini-strong",
                        provider="gemini",
                        model_id=strong_gemini,
                        tier="strong",
                        timeout_s=float(os.getenv("LLM_STRONG_TIMEOUT_S", "8.0")),
                    )
                )

        if os.getenv("OPENAI_API_KEY", "").strip():
            slots.append(
                ModelSlot(
                    name="openai-backup",
                    provider="openai",
                    model_id=os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip(),
                    tier="backup",
                    timeout_s=float(os.getenv("LLM_STRONG_TIMEOUT_S", "8.0")),
                )
            )

        if os.getenv("GROQ_API_KEY", "").strip():
            slots.append(
                ModelSlot(
                    name="groq-backup",
                    provider="groq",
                    model_id=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip(),
                    tier="backup",
                    timeout_s=float(os.getenv("LLM_FAST_TIMEOUT_S", "5.0")),
                )
            )

        if os.getenv("OPENROUTER_API_KEY", "").strip():
            slots.append(
                ModelSlot(
                    name="openrouter-backup",
                    provider="openrouter",
                    model_id=os.getenv("OPENROUTER_MODEL", "openrouter/free").strip() or "openrouter/free",
                    tier="backup",
                    timeout_s=float(os.getenv("LLM_STRONG_TIMEOUT_S", "8.0")),
                )
            )

        return slots

    def configured_slot_summary(self) -> list[dict[str, Any]]:
        """Return non-secret Key Shelf status for diagnostics."""
        now = time.monotonic()
        return [
            {
                "name": slot.name,
                "provider": slot.provider,
                "model_id": slot.model_id,
                "tier": slot.tier,
                "timeout_s": slot.timeout_s,
                "healthy": now >= self._unhealthy_until.get(slot.name, 0.0),
            }
            for slot in self._slots
        ]

    def ordered_slots(self, preferred_tier: str) -> list[ModelSlot]:
        """Order healthy slots starting with preferred_tier, then remaining slots as failover."""
        now = time.monotonic()
        healthy = [s for s in self._slots if now >= self._unhealthy_until.get(s.name, 0.0)]
        candidates = healthy or list(self._slots)

        if preferred_tier == "strong":
            priority = {"strong": 0, "fast": 1, "backup": 2}
        else:
            priority = {"fast": 0, "strong": 1, "backup": 2}
        return sorted(candidates, key=lambda s: priority.get(s.tier, 9))

    async def _invoke_slot(self, slot: ModelSlot, system: str, user: str) -> tuple[str, int, int]:
        if slot.provider == "gemini":
            if self._gemini_client is None:
                raise RuntimeError("GEMINI_API_KEY is not configured.")
            config = types.GenerateContentConfig(system_instruction=system)
            resp = await asyncio.wait_for(
                self._gemini_client.aio.models.generate_content(
                    model=slot.model_id,
                    contents=user,
                    config=config,
                ),
                timeout=slot.timeout_s,
            )
            tok_in, tok_out = _extract_usage(resp)
            return (getattr(resp, "text", None) or "").strip(), tok_in, tok_out

        # OpenAI-compatible chat completions (OpenAI, Groq, or OpenRouter) when configured.
        headers: dict[str, str] = {}
        if slot.provider == "openai":
            url = "https://api.openai.com/v1/chat/completions"
            api_key = os.getenv("OPENAI_API_KEY", "").strip()
        elif slot.provider == "openrouter":
            url = "https://openrouter.ai/api/v1/chat/completions"
            api_key = os.getenv("OPENROUTER_API_KEY", "").strip()
            headers["HTTP-Referer"] = os.getenv("OPENROUTER_REFERER", "http://127.0.0.1:8000")
            headers["X-Title"] = "Daily Brew AI"
        else:
            url = "https://api.groq.com/openai/v1/chat/completions"
            api_key = os.getenv("GROQ_API_KEY", "").strip()

        headers["Authorization"] = f"Bearer {api_key}"

        async with httpx.AsyncClient(timeout=slot.timeout_s) as http:
            r = await http.post(
                url,
                headers=headers,
                json={
                    "model": slot.model_id,
                    "messages": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                },
            )
            r.raise_for_status()
            payload = r.json()
            text = (payload["choices"][0]["message"].get("content") or "").strip()
            usage = payload.get("usage") or {}
            return (
                text,
                int(usage.get("prompt_tokens", 0)),
                int(usage.get("completion_tokens", 0)),
            )

    async def generate_with_failover(
        self,
        system: str,
        user: str,
        *,
        preferred_tier: str = "fast",
    ) -> dict[str, Any]:
        """Try ordered Key Shelf slots; switch models automatically on timeout, 429, or 5xx."""
        slots = self.ordered_slots(preferred_tier)
        if not slots:
            raise RuntimeError("No LLM API keys are configured on the Key Shelf.")

        attempts: list[dict[str, str]] = []
        for slot in slots:
            try:
                text, tok_in, tok_out = await self._invoke_slot(slot, system, user)
                return {
                    "answer": text,
                    "input_tokens": tok_in,
                    "output_tokens": tok_out,
                    "model_used": slot.model_id,
                    "slot_used": slot.name,
                    "failover_attempts": attempts,
                }
            except (asyncio.TimeoutError, genai_errors.APIError, httpx.HTTPError, RuntimeError) as exc:
                reason = "timeout" if isinstance(exc, asyncio.TimeoutError) else type(exc).__name__
                attempts.append({"slot": slot.name, "model_id": slot.model_id, "error": reason})
                # Put failing slot into brief cooldown so concurrent threads route around it.
                self._unhealthy_until[slot.name] = time.monotonic() + self.cooldown_seconds

        raise RuntimeError(f"All Key Shelf models failed: {attempts}")
