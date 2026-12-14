"""Async FastAPI application for Part C Order Support and Brew Buddy Production Assistant."""

from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field

from backend.auth_routes import SESSION_COOKIE_NAME, _hash_token, build_auth_router
from backend.cache import CacheBackend, create_cache_backend
from backend.db import PostgresStore
from backend.email_config import SmtpSettings, load_smtp_settings
from backend.email_service import EmailAuthProvider, RealSmtpEmailProvider
from backend.key_shelf import KeyShelf
from backend.memory import ChatMemoryManager
from backend.retriever import BM25Retriever, load_kb_entries
from backend.router import AssistantRouter

TEMPLATES_DIR = Path(__file__).resolve().parent / "templates"


class ChatRequest(BaseModel):
    """Validated payload for Brew Buddy chat requests."""

    session_id: str = Field(min_length=1, max_length=120)
    question: str = Field(min_length=1, max_length=1000)
    customer_phone: str | None = Field(default=None, max_length=20)
    customer_email: str | None = Field(default=None, max_length=254)


def _allowed_origins() -> list[str]:
    raw = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173,http://127.0.0.1:5173")
    origins = [origin.strip() for origin in raw.split(",") if origin.strip() and origin.strip() != "*"]
    return origins or ["http://localhost:5173"]


def create_app(
    *,
    store: Any | None = None,
    cache: CacheBackend | None = None,
    key_shelf: KeyShelf | None = None,
    email_provider: EmailAuthProvider | None = None,
    email_settings: SmtpSettings | None = None,
    max_concurrent_llm: int = 16,
) -> FastAPI:
    """Create FastAPI app with injected or default Postgres, Cache, Key Shelf, and Email OTP."""

    resolved_email_settings = email_settings or load_smtp_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        active_store = store or PostgresStore()
        if hasattr(active_store, "init_schema"):
            active_store.init_schema()
        active_cache = cache or create_cache_backend()
        active_shelf = key_shelf or KeyShelf()
        active_email = email_provider
        if active_email is None and resolved_email_settings.email_auth_enabled:
            active_email = RealSmtpEmailProvider(resolved_email_settings)

        retriever = BM25Retriever(load_kb_entries("kb"))
        memory = ChatMemoryManager(active_store, active_cache)
        router = AssistantRouter(
            db=active_store,
            cache=active_cache,
            retriever=retriever,
            key_shelf=active_shelf,
            memory=memory,
        )

        app.state.store = active_store
        app.state.cache = active_cache
        app.state.key_shelf = active_shelf
        app.state.router = router
        app.state.email_settings = resolved_email_settings
        app.state.email_provider = active_email
        app.state.llm_semaphore = asyncio.Semaphore(max_concurrent_llm)
        try:
            yield
        finally:
            if store is None:
                active_store.close()
            if cache is None:
                await active_cache.close()

    app = FastAPI(title="Daily Brew Support & Brew Buddy API", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_allowed_origins(),
        allow_credentials=True,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-CSRF-Token"],
    )
    app.include_router(build_auth_router())
    templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

    @app.get("/", response_class=HTMLResponse)
    async def support_home(request: Request, q: str = "") -> HTMLResponse:
        search_result = None
        error = None
        if q.strip():
            try:
                search_result = await _cached_search(app, q)
            except ValueError as exc:
                error = str(exc)

        tickets = app.state.store.get_open_tickets(limit=200)
        return templates.TemplateResponse(
            request=request,
            name="support.html",
            context={
                "query": q,
                "search_result": search_result,
                "error": error,
                "tickets": tickets,
            },
        )

    @app.get("/api/search")
    async def api_search(q: str = Query(..., min_length=1, max_length=64)) -> dict[str, Any]:
        try:
            return await _cached_search(app, q)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    @app.get("/api/tickets/open")
    async def api_open_tickets(limit: int = Query(100, ge=1, le=500)) -> dict[str, Any]:
        tickets = app.state.store.get_open_tickets(limit=limit)
        return {"count": len(tickets), "tickets": tickets}

    @app.get("/api/products")
    async def api_products() -> dict[str, Any]:
        cached = await app.state.cache.get_json("store:products")
        if cached is not None:
            return {"source": "cache", "products": cached}
        products = app.state.store.list_products()
        await app.state.cache.set_json("store:products", products, ttl_seconds=120)
        return {"source": "postgres", "products": products}

    @app.get("/api/health")
    async def api_health() -> dict[str, Any]:
        return {
            "status": "ok",
            "key_shelf_slots": app.state.key_shelf.configured_slot_summary(),
            "email_auth": app.state.email_settings.safe_summary(),
        }

    @app.get("/api/chat/sessions")
    async def api_chat_sessions(
        prefix: str = Query(default="", max_length=120),
        limit: int = Query(20, ge=1, le=50),
    ) -> dict[str, Any]:
        if hasattr(app.state.store, "list_chat_sessions"):
            sessions = app.state.store.list_chat_sessions(prefix=prefix, limit=limit)
        else:
            sessions = []
        return {"sessions": sessions}

    @app.get("/api/chat/history")
    async def api_chat_history(
        session_id: str = Query(..., min_length=1, max_length=120),
        limit: int = Query(40, ge=1, le=100),
    ) -> dict[str, Any]:
        turns = app.state.store.get_session_messages(session_id.strip(), limit=limit)
        return {"session_id": session_id.strip(), "messages": turns}

    @app.delete("/api/chat/history")
    async def api_clear_chat_history(
        session_id: str = Query(..., min_length=1, max_length=120),
    ) -> dict[str, Any]:
        clean_id = session_id.strip()
        deleted = 0
        if hasattr(app.state.store, "clear_session_messages"):
            deleted = app.state.store.clear_session_messages(clean_id)
        await app.state.cache.delete(f"chat:recent:{clean_id}")
        return {"cleared": True, "session_id": clean_id, "deleted": deleted}

    @app.post("/api/chat")
    async def api_chat(payload: ChatRequest, request: Request) -> dict[str, Any]:
        allowed = await app.state.cache.check_rate_limit(
            f"chat:{payload.session_id}", limit=30, window_seconds=60
        )
        if not allowed:
            raise HTTPException(status_code=429, detail="Too many requests for this session.")

        session_phone = payload.customer_phone
        session_email = payload.customer_email
        raw_session = request.cookies.get(SESSION_COOKIE_NAME, "").strip()
        if raw_session and hasattr(app.state.store, "get_auth_session"):
            auth_sess = app.state.store.get_auth_session(_hash_token(raw_session))
            if auth_sess is not None:
                session_phone = session_phone or auth_sess.get("phone_e164")
                session_email = session_email or auth_sess.get("email")

        async with app.state.llm_semaphore:
            return await app.state.router.handle_chat(
                session_id=payload.session_id.strip(),
                question=payload.question.strip(),
                customer_phone=session_phone,
                customer_email=session_email,
            )

    return app


async def _cached_search(app: FastAPI, raw_query: str) -> dict[str, Any]:
    normalized_key = f"orders:search:{raw_query.strip().lower()}"
    cached = await app.state.cache.get_json(normalized_key)
    if cached is not None:
        return cached
    result = app.state.store.search_orders(raw_query)
    await app.state.cache.set_json(normalized_key, result, ttl_seconds=30)
    return result


app = create_app()
