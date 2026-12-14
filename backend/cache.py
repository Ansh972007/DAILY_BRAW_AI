"""Async cache and rate-limit transport layer (Redis in prod/Docker, in-memory TTL locally)."""

from __future__ import annotations

import asyncio
import json
import os
import time
from typing import Any, Protocol


class CacheBackend(Protocol):
    """Protocol implemented by both InMemoryTTLCache and RedisCache."""

    async def get_json(self, key: str) -> Any | None: ...
    async def set_json(self, key: str, value: Any, ttl_seconds: int = 60) -> None: ...
    async def delete(self, key: str) -> None: ...
    async def check_rate_limit(self, key: str, limit: int, window_seconds: int) -> bool: ...
    async def close(self) -> None: ...


class InMemoryTTLCache:
    """Process-local async TTL cache used when REDIS_URL is not configured."""

    def __init__(self) -> None:
        self._store: dict[str, tuple[float, str]] = {}
        self._rate_hits: dict[str, list[float]] = {}
        self._lock = asyncio.Lock()

    async def get_json(self, key: str) -> Any | None:
        async with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            expires_at, raw = entry
            if time.monotonic() >= expires_at:
                self._store.pop(key, None)
                return None
            return json.loads(raw)

    async def set_json(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        async with self._lock:
            self._store[key] = (
                time.monotonic() + max(1, ttl_seconds),
                json.dumps(value, ensure_ascii=False, default=str),
            )

    async def delete(self, key: str) -> None:
        async with self._lock:
            self._store.pop(key, None)

    async def check_rate_limit(self, key: str, limit: int, window_seconds: int) -> bool:
        """Return True if under limit, False if rate-limited."""
        now = time.monotonic()
        cutoff = now - max(1, window_seconds)
        async with self._lock:
            hits = [ts for ts in self._rate_hits.get(key, []) if ts > cutoff]
            if len(hits) >= limit:
                self._rate_hits[key] = hits
                return False
            hits.append(now)
            self._rate_hits[key] = hits
            return True

    async def close(self) -> None:
        return None


class RedisCache:
    """Redis-backed async cache and rate limiter for multi-worker / Docker deployments."""

    def __init__(self, redis_url: str) -> None:
        import redis.asyncio as aioredis

        self._client = aioredis.from_url(redis_url, decode_responses=True)

    async def get_json(self, key: str) -> Any | None:
        raw = await self._client.get(key)
        return json.loads(raw) if raw is not None else None

    async def set_json(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        await self._client.set(
            key,
            json.dumps(value, ensure_ascii=False, default=str),
            ex=max(1, ttl_seconds),
        )

    async def delete(self, key: str) -> None:
        await self._client.delete(key)

    async def check_rate_limit(self, key: str, limit: int, window_seconds: int) -> bool:
        rl_key = f"rl:{key}"
        count = await self._client.incr(rl_key)
        if count == 1:
            await self._client.expire(rl_key, max(1, window_seconds))
        return int(count) <= limit

    async def close(self) -> None:
        await self._client.aclose()


def create_cache_backend() -> CacheBackend:
    """Return RedisCache when REDIS_URL is set, otherwise InMemoryTTLCache."""
    redis_url = os.getenv("REDIS_URL", "").strip()
    if redis_url:
        return RedisCache(redis_url)
    return InMemoryTTLCache()
