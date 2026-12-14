"""Tests for Step 2 production backend: Key Shelf failover, History RAG, SQL/KB router, concurrency."""

from __future__ import annotations

import asyncio
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.cache import InMemoryTTLCache
from backend.key_shelf import KeyShelf, ModelSlot
from tests.test_phase3_orders import FakeOrderStore


class FakeFailoverKeyShelf(KeyShelf):
    """Test Key Shelf with deterministic simulated timeout + failover behavior."""

    def __init__(self, *, fail_fast_slot: bool = False) -> None:
        self.cooldown_seconds = 60.0
        self._unhealthy_until = {}
        self._gemini_client = None
        self.fail_fast_slot = fail_fast_slot
        self.invoked_models: list[str] = []
        self._slots = [
            ModelSlot("fast-slot", "gemini", "gemini-fast-sim", "fast", 0.5),
            ModelSlot("strong-slot", "openai", "gpt-strong-sim", "strong", 1.0),
        ]

    async def _invoke_slot(self, slot: ModelSlot, system: str, user: str) -> tuple[str, int, int]:
        self.invoked_models.append(slot.model_id)
        if self.fail_fast_slot and slot.tier == "fast":
            raise asyncio.TimeoutError()
        if "[STORE SQL DATA]\n" in system and "DB10231" in system:
            return "Order DB10231 is shipped via Delhivery (AWB DL883201).", 180, 18
        if "[PAST CHAT HISTORY]\n" in system and "hazelnut" in system.lower():
            return "Earlier you mentioned preferring Hazelnut Cold Brew (₹570 for 6 pack).", 160, 16
        return "Cold brew lasts 7 days refrigerated at 2-6°C.", 140, 12


def test_key_shelf_fails_over_on_timeout_and_routes_around_unhealthy_slot() -> None:
    shelf = FakeFailoverKeyShelf(fail_fast_slot=True)
    result = asyncio.run(shelf.generate_with_failover("sys", "hi", preferred_tier="fast"))
    assert result["model_used"] == "gpt-strong-sim"
    assert result["failover_attempts"][0]["error"] == "timeout"

    # Subsequent fast-tier request skips fast-slot while it is in cooldown.
    shelf.invoked_models.clear()
    result2 = asyncio.run(shelf.generate_with_failover("sys", "hi", preferred_tier="fast"))
    assert result2["model_used"] == "gpt-strong-sim"
    assert shelf.invoked_models == ["gpt-strong-sim"]


def test_router_differentiates_sql_vs_kb_and_isolates_user_history_rag() -> None:
    store = FakeOrderStore()
    cache = InMemoryTTLCache()
    shelf = FakeFailoverKeyShelf()
    app = create_app(store=store, cache=cache, key_shelf=shelf)

    with TestClient(app) as client:
        # 1. Store SQL query
        r1 = client.post(
            "/api/chat",
            json={"session_id": "user-a", "question": "Where is my order DB10231?"},
        )
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["sources_used"]["store_sql"] is True
        assert "DB10231" in d1["answer"]

        # 2. Seed enough turns for user-a so older turn moves out of recent window into History RAG
        for idx in range(4):
            client.post(
                "/api/chat",
                json={
                    "session_id": "user-a",
                    "question": (
                        "I prefer hazelnut cold brew."
                        if idx == 0
                        else f"Tell me brewing tip {idx}"
                    ),
                },
            )

        # User-a follow-up retrieves hazelnut turn from older History RAG
        r_hist = client.post(
            "/api/chat",
            json={"session_id": "user-a", "question": "Which flavor did I say I prefer?"},
        )
        assert r_hist.status_code == 200
        assert r_hist.json()["sources_used"]["rag_history_turns"] >= 1
        assert "Hazelnut" in r_hist.json()["answer"]

        # 3. User-b session is strictly isolated from User-a's history
        r_other = client.post(
            "/api/chat",
            json={"session_id": "user-b", "question": "Which flavor did I say I prefer?"},
        )
        assert r_other.status_code == 200
        assert r_other.json()["sources_used"]["recent_history_turns"] == 0
        assert r_other.json()["sources_used"]["rag_history_turns"] == 0


def test_products_endpoint_uses_cache_after_first_hit() -> None:
    store = FakeOrderStore()
    cache = InMemoryTTLCache()
    app = create_app(store=store, cache=cache, key_shelf=FakeFailoverKeyShelf())
    with TestClient(app) as client:
        first = client.get("/api/products").json()
        second = client.get("/api/products").json()
        assert first["source"] == "postgres"
        assert second["source"] == "cache"
        assert len(second["products"]) == 1


def test_concurrent_multi_user_sessions_and_rate_limit() -> None:
    import httpx

    store = FakeOrderStore()
    cache = InMemoryTTLCache()
    shelf = FakeFailoverKeyShelf()
    app = create_app(store=store, cache=cache, key_shelf=shelf, max_concurrent_llm=4)

    async def run_concurrent() -> None:
        transport = httpx.ASGITransport(app=app)
        async with app.router.lifespan_context(app):
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                tasks = [
                    client.post(
                        "/api/chat",
                        json={"session_id": f"sess-{i}", "question": "How long does cold brew last?"},
                    )
                    for i in range(6)
                ]
                responses = await asyncio.gather(*tasks)
                assert all(r.status_code == 200 for r in responses)
                returned_sessions = {r.json()["session_id"] for r in responses}
                assert returned_sessions == {f"sess-{i}" for i in range(6)}

    asyncio.run(run_concurrent())


def test_key_shelf_discovers_and_invokes_openrouter_backup(monkeypatch: pytest.MonkeyPatch) -> None:
    import httpx

    monkeypatch.setattr("backend.key_shelf.load_dotenv", lambda *a, **k: False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-key")
    monkeypatch.setenv("OPENROUTER_MODEL", "openrouter/free")

    captured: dict = {}

    class _FakeResp:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return {
                "choices": [{"message": {"content": "Classic Cold Brew costs ₹540."}}],
                "usage": {"prompt_tokens": 90, "completion_tokens": 11},
            }

    class _FakeAsyncClient:
        def __init__(self, *args, **kwargs) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args) -> None:
            return None

        async def post(self, url: str, *, headers: dict, json: dict):
            captured["url"] = url
            captured["headers"] = headers
            captured["json"] = json
            return _FakeResp()

    monkeypatch.setattr(httpx, "AsyncClient", _FakeAsyncClient)

    shelf = KeyShelf()
    summary = shelf.configured_slot_summary()
    assert len(summary) == 1
    assert summary[0]["provider"] == "openrouter"
    assert summary[0]["model_id"] == "openrouter/free"
    assert "sk-or-test-key" not in str(summary)

    result = asyncio.run(shelf.generate_with_failover("System", "How much?", preferred_tier="fast"))
    assert result["model_used"] == "openrouter/free"
    assert result["slot_used"] == "openrouter-backup"
    assert result["answer"] == "Classic Cold Brew costs ₹540."
    assert result["input_tokens"] == 90
    assert result["output_tokens"] == 11
    assert captured["url"] == "https://openrouter.ai/api/v1/chat/completions"
    assert captured["headers"]["Authorization"] == "Bearer sk-or-test-key"
    assert captured["json"]["model"] == "openrouter/free"


def test_key_shelf_multi_key_alternation_and_prompt_routing(monkeypatch: pytest.MonkeyPatch) -> None:
    from backend.router import AssistantRouter
    from backend.memory import ChatMemoryManager
    from backend.retriever import BM25Retriever, load_kb_entries

    monkeypatch.setattr("backend.key_shelf.load_dotenv", lambda *a, **k: False)
    monkeypatch.setenv("GEMINI_API_KEY", "fake-gem-1")
    monkeypatch.setenv("GEMINI_API_KEYS", "fake-gem-1,fake-gem-2")
    monkeypatch.setenv("OPENROUTER_API_KEY", "fake-or-1")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)

    shelf = KeyShelf()
    summary = shelf.configured_slot_summary()
    slot_names = [s["name"] for s in summary]
    assert "gemini-fast" in slot_names
    assert "gemini-fast-alt-2" in slot_names
    assert "openrouter-backup" in slot_names
    assert "fake-gem-1" not in str(summary)
    assert "fake-gem-2" not in str(summary)

    # Same-tier consecutive calls rotate between alternating Gemini key slots (even with preferred_provider)
    first_order = [
        s.name
        for s in shelf.ordered_slots("fast", prompt_hint="What is the price of cold brew?", preferred_provider="gemini")
        if s.tier == "fast"
    ]
    second_order = [
        s.name
        for s in shelf.ordered_slots("fast", prompt_hint="What is the price of cold brew?", preferred_provider="gemini")
        if s.tier == "fast"
    ]
    assert set(first_order) == {"gemini-fast", "gemini-fast-alt-2"}
    assert first_order[0] != second_order[0]

    # Prompt-based routing + deterministic fallback when all LLM keys fail
    async def _always_fail(slot, system, user):
        raise asyncio.TimeoutError()

    monkeypatch.setattr(shelf, "_invoke_slot", _always_fail)
    store = FakeOrderStore()
    cache = InMemoryTTLCache()
    router = AssistantRouter(
        db=store,
        cache=cache,
        retriever=BM25Retriever(load_kb_entries()),
        key_shelf=shelf,
        memory=ChatMemoryManager(db=store, cache=cache),
    )

    assert router.select_routing_strategy("Recommend the best cold brew flavor", False)[2] == "prompt-alternating-craft"
    assert router.select_routing_strategy("I am pregnant can I drink cold brew?", False)[0] == "strong"

    fallback_res = asyncio.run(router.handle_chat(session_id="fb-test", question="Where is order DB10231?"))
    assert fallback_res["slot_used"] == "fallback"
    assert fallback_res["model_used"] == "deterministic-fallback"
    assert "DB10231" in fallback_res["answer"]
