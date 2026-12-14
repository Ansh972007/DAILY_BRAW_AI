"""Hybrid user conversation memory: sliding window + BM25 RAG over older session turns."""

from __future__ import annotations

from typing import Any

from rank_bm25 import BM25Okapi

from backend.cache import CacheBackend
from backend.retriever import tokenize


class ChatMemoryManager:
    """Stores per-session chat turns and retrieves bounded relevant history via BM25."""

    def __init__(self, db: Any, cache: CacheBackend, recent_window: int = 4) -> None:
        self.db = db
        self.cache = cache
        self.recent_window = recent_window

    async def get_context(
        self,
        session_id: str,
        query: str,
        *,
        older_top_k: int = 2,
    ) -> dict[str, Any]:
        """Return recent verbatim turns and BM25-matched older turns strictly for session_id."""
        cache_key = f"chat:recent:{session_id}"
        cached = await self.cache.get_json(cache_key)
        if cached is not None:
            all_turns: list[dict[str, Any]] = cached
        else:
            all_turns = self.db.get_session_messages(session_id, limit=40)
            if all_turns:
                await self.cache.set_json(cache_key, all_turns, ttl_seconds=1800)

        if not all_turns:
            return {"recent_turns": [], "retrieved_older_turns": []}

        recent = all_turns[-self.recent_window :]
        older = all_turns[: -self.recent_window]
        if not older or older_top_k <= 0:
            return {"recent_turns": recent, "retrieved_older_turns": []}

        corpus = [tokenize(turn["content"]) for turn in older]
        query_tokens = tokenize(query)
        if not query_tokens or not any(corpus):
            return {"recent_turns": recent, "retrieved_older_turns": []}

        bm25 = BM25Okapi(corpus)
        scores = bm25.get_scores(query_tokens)
        ranked = sorted(zip(scores, older), key=lambda pair: pair[0], reverse=True)
        matched_older = [turn for score, turn in ranked if score > 0][:older_top_k]
        return {"recent_turns": recent, "retrieved_older_turns": matched_older}

    async def record_exchange(
        self,
        session_id: str,
        user_text: str,
        assistant_text: str,
        *,
        customer_phone: str | None = None,
        model_used: str | None = None,
    ) -> None:
        """Persist user & assistant turns to PostgreSQL and refresh Redis/cache session buffer."""
        self.db.append_chat_message(
            session_id, "user", user_text, customer_phone=customer_phone
        )
        self.db.append_chat_message(
            session_id,
            "assistant",
            assistant_text,
            customer_phone=customer_phone,
            model_used=model_used,
        )
        updated = self.db.get_session_messages(session_id, limit=40)
        await self.cache.set_json(f"chat:recent:{session_id}", updated, ttl_seconds=1800)
