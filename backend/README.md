# backend/

FastAPI app, PostgreSQL store, Redis-ready cache, Key Shelf, router, Email OTP auth, and LLM helpers.

- `llm.py` — `call_llm(system, user)` used by `baseline.py` and `optimized.py`.
- `retriever.py` — BM25 top-k KB retriever with Hinglish synonyms and medical safety gate.
- `db.py` — Pooled PostgreSQL (`psycopg_pool`) repository for `orders`, `tickets`, `products`, `chat_messages`, `customers`, `email_otp_challenges`, and `auth_sessions`.
- `order_service.py` — Part C query classification, >7-day shipped flag, and status-based editable reply templates.
- `cache.py` — Async `CacheBackend` (`RedisCache` when `REDIS_URL` is set, `InMemoryTTLCache` locally).
- `key_shelf.py` — Async multi-model/provider Key Shelf with timeouts, circuit breaker, and failover.
- `memory.py` — Hybrid sliding-window + BM25 history RAG scoped strictly per `session_id`.
- `router.py` — Differentiates Store SQL, KB RAG, and Chat History RAG, and selects model tier.
- `email_config.py` — Loads & validates SMTP configuration and `OTP_PEPPER` from `.env` without exposing secrets.
- `email_service.py` — Generates cryptographic 6-digit OTPs, salted HMAC-SHA256 hashes, `RealSmtpEmailProvider` (`smtplib` TLS), and `MockEmailProvider`.
- `auth_routes.py` — `/api/v1/auth/email/send-otp`, `/resend-otp`, `/verify-otp`, `/me`, `/my-orders`, `/logout` with `HttpOnly` sessions and CSRF checks.
- `app.py` — Async FastAPI application (`GET /`, `/api/search`, `/api/tickets/open`, `/api/products`, `/api/chat`, `/api/health`, plus auth router).
