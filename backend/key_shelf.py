"""Key Shelf and async model failover manager (prompt-based alternation, multi-key rotation, timeout & circuit breaker)."""

from __future__ import annotations

import asyncio
import hashlib
import os
import time
from dataclasses import dataclass, field
from typing import Any

import httpx
from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from backend.llm import _extract_usage


def _parse_key_pool(single_env: str, multi_env: str, alt_env: str = "") -> list[str]:
    """Collect unique, non-empty API keys from primary, comma-separated, and alt env vars."""
    raw_items: list[str] = []
    for var_name in (single_env, multi_env, alt_env):
        if not var_name:
            continue
        raw = os.getenv(var_name, "").strip()
        if raw:
            raw_items.extend(part.strip() for part in raw.split(","))

    unique: list[str] = []
    for item in raw_items:
        if item and item not in unique:
            unique.append(item)
    return unique


@dataclass(frozen=True)
class ModelSlot:
    """Single configured provider/model/key candidate on the Key Shelf."""

    name: str
    provider: str  # "gemini" | "openai" | "groq" | "openrouter"
    model_id: str
    tier: str  # "fast" | "strong" | "backup"
    timeout_s: float
    api_key: str = field(default="", repr=False, compare=False)


class KeyShelf:
    """Manages configured key pools, prompt-based alternation, timeouts, circuit breakers, and failover."""

    def __init__(self, cooldown_seconds: float = 60.0) -> None:
        load_dotenv()
        self.cooldown_seconds = cooldown_seconds
        self._unhealthy_until: dict[str, float] = {}
        self._gemini_clients: dict[str, genai.Client] = {}
        self._gemini_client: genai.Client | None = None
        self._rr_counter: int = 0
        self._slots = self._discover_slots()

    def _discover_slots(self) -> list[ModelSlot]:
        slots: list[ModelSlot] = []
        gemini_keys = _parse_key_pool("GEMINI_API_KEY", "GEMINI_API_KEYS", "GEMINI_API_KEY_ALT")
        primary_gemini = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
        strong_gemini = os.getenv("GEMINI_STRONG_MODEL", "gemini-3.5-flash").strip()
        fast_timeout = float(os.getenv("LLM_FAST_TIMEOUT_S", "5.0"))
        strong_timeout = float(os.getenv("LLM_STRONG_TIMEOUT_S", "8.0"))

        for idx, g_key in enumerate(gemini_keys, start=1):
            client = genai.Client(api_key=g_key)
            self._gemini_clients[g_key] = client
            if self._gemini_client is None:
                self._gemini_client = client
            suffix = "" if idx == 1 else f"-alt-{idx}"
            slots.append(
                ModelSlot(
                    name=f"gemini-fast{suffix}",
                    provider="gemini",
                    model_id=primary_gemini,
                    tier="fast",
                    timeout_s=fast_timeout,
                    api_key=g_key,
                )
            )
            if strong_gemini and strong_gemini != primary_gemini:
                slots.append(
                    ModelSlot(
                        name=f"gemini-strong{suffix}",
                        provider="gemini",
                        model_id=strong_gemini,
                        tier="strong",
                        timeout_s=strong_timeout,
                        api_key=g_key,
                    )
                )

        for idx, o_key in enumerate(
            _parse_key_pool("OPENAI_API_KEY", "OPENAI_API_KEYS", "OPENAI_API_KEY_ALT"), start=1
        ):
            suffix = "" if idx == 1 else f"-alt-{idx}"
            slots.append(
                ModelSlot(
                    name=f"openai-backup{suffix}",
                    provider="openai",
                    model_id=os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip(),
                    tier="backup",
                    timeout_s=strong_timeout,
                    api_key=o_key,
                )
            )

        for idx, gr_key in enumerate(
            _parse_key_pool("GROQ_API_KEY", "GROQ_API_KEYS", "GROQ_API_KEY_ALT"), start=1
        ):
            suffix = "" if idx == 1 else f"-alt-{idx}"
            slots.append(
                ModelSlot(
                    name=f"groq-backup{suffix}",
                    provider="groq",
                    model_id=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip(),
                    tier="backup",
                    timeout_s=fast_timeout,
                    api_key=gr_key,
                )
            )

        for idx, or_key in enumerate(
            _parse_key_pool("OPENROUTER_API_KEY", "OPENROUTER_API_KEYS", "OPENROUTER_API_KEY_ALT"),
            start=1,
        ):
            suffix = "" if idx == 1 else f"-alt-{idx}"
            slots.append(
                ModelSlot(
                    name=f"openrouter-backup{suffix}",
                    provider="openrouter",
                    model_id=os.getenv("OPENROUTER_MODEL", "openrouter/free").strip() or "openrouter/free",
                    tier="backup",
                    timeout_s=strong_timeout,
                    api_key=or_key,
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

    def ordered_slots(
        self,
        preferred_tier: str,
        *,
        prompt_hint: str = "",
        preferred_provider: str | None = None,
    ) -> list[ModelSlot]:
        """Order healthy slots by prompt-selected tier/provider while alternating keys within each tier."""
        now = time.monotonic()
        healthy = [s for s in self._slots if now >= self._unhealthy_until.get(s.name, 0.0)]
        candidates = healthy or list(self._slots)

        if preferred_tier == "strong":
            priority = {"strong": 0, "fast": 1, "backup": 2}
        elif preferred_tier == "backup":
            priority = {"backup": 0, "fast": 1, "strong": 2}
        else:
            priority = {"fast": 0, "strong": 1, "backup": 2}

        buckets: dict[int, list[ModelSlot]] = {}
        for slot in candidates:
            rank = priority.get(slot.tier, 9)
            buckets.setdefault(rank, []).append(slot)

        # Deterministic prompt-based + round-robin offset so consecutive or distinct prompts alternate keys
        seed = getattr(self, "_rr_counter", 0)
        self._rr_counter = seed + 1
        if prompt_hint:
            seed += int(hashlib.blake2b(prompt_hint.encode("utf-8"), digest_size=2).hexdigest(), 16)

        ordered: list[ModelSlot] = []
        for rank in sorted(buckets):
            group = buckets[rank]
            if preferred_provider:
                preferred = [s for s in group if s.provider == preferred_provider]
                others = [s for s in group if s.provider != preferred_provider]
                if len(preferred) > 1:
                    off = seed % len(preferred)
                    preferred = preferred[off:] + preferred[:off]
                if len(others) > 1:
                    off = seed % len(others)
                    others = others[off:] + others[:off]
                group = preferred + others
            elif len(group) > 1:
                offset = seed % len(group)
                group = group[offset:] + group[:offset]
            ordered.extend(group)
        return ordered

    async def _invoke_slot(self, slot: ModelSlot, system: str, user: str) -> tuple[str, int, int]:
        if slot.provider == "gemini":
            client = self._gemini_clients.get(slot.api_key) if slot.api_key else None
            if client is None:
                client = self._gemini_client
            if client is None:
                raise RuntimeError("GEMINI_API_KEY is not configured.")
            config = types.GenerateContentConfig(system_instruction=system)
            resp = await asyncio.wait_for(
                client.aio.models.generate_content(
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
            api_key = slot.api_key or os.getenv("OPENAI_API_KEY", "").strip()
        elif slot.provider == "openrouter":
            url = "https://openrouter.ai/api/v1/chat/completions"
            api_key = slot.api_key or os.getenv("OPENROUTER_API_KEY", "").strip()
            headers["HTTP-Referer"] = os.getenv("OPENROUTER_REFERER", "http://127.0.0.1:8000")
            headers["X-Title"] = "Daily Brew AI"
        else:
            url = "https://api.groq.com/openai/v1/chat/completions"
            api_key = slot.api_key or os.getenv("GROQ_API_KEY", "").strip()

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
        prompt_hint: str = "",
        preferred_provider: str | None = None,
    ) -> dict[str, Any]:
        """Alternate keys per prompt and automatically fail over across keys, tiers, and providers."""
        try:
            slots = self.ordered_slots(
                preferred_tier,
                prompt_hint=prompt_hint or user,
                preferred_provider=preferred_provider,
            )
        except TypeError:
            # Backwards-compatible fallback for subclasses with 1-arg ordered_slots(preferred_tier)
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
