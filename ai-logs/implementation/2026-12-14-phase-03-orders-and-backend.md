# Phase 3 Implementation Log — 2026-12-14

## Summary

- Recorded the owner's override choosing PostgreSQL over SQLite (`AI_NOTES.md`, `docs/decisions/ADR-004-sqlite-part-c.md`, `docs/DATABASE.md`).
- Generated `data/orders.csv` (1,000 rows) and `data/tickets.csv` (120 rows) via `scripts/generate_data.py`.
- Installed user-space PostgreSQL 17.12-4 binaries under `C:\Users\anshv\pgsql` (since `winget` hit HTTP 403 on `get.enterprisedb.com` and `curl` hit Schannel root error; downloaded via Python `httpx` with `certifi` CAs). Initialized cluster and ran on `localhost:5432`.
- Built `backend/db.py`, `backend/order_service.py`, `backend/cache.py`, `backend/key_shelf.py`, `backend/memory.py`, `backend/router.py`, `backend/app.py`, `backend/templates/support.html`, and `scripts/seed_postgres.py`.
- Seeded PostgreSQL (`{'products': 4, 'orders': 1000, 'tickets': 120}`).

## Verification

- `.\.venv\Scripts\python.exe -m pytest -v` → **20 passed** (covers Phases 1, 2, Part C business logic, Key Shelf failover, History RAG isolation, multi-user concurrency, and live PostgreSQL + FastAPI routes).
- Live `POST /api/chat` smoke test on `"My order DB10231 is still shipped, can I cancel it?"` → HTTP 200, `store_sql=True`, `kb_ids=['kb-015', 'kb-014', 'kb-004']`, observed real `gemini-3.5-flash` timeout automatically failing over to `gemini-3.5-flash-lite` (`513` in / `84` out).
