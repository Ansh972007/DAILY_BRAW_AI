# Phase 03 context

Verify files directly in the repo; do not assume prior claims without checking.

## Current project state (2026-12-14)

- Phase 3 (Part C Order Support Tool on PostgreSQL 17 + Production Assistant Backend) is `done` and verified locally without Docker.
- Local PostgreSQL 17.12-4 user-space binaries live at `C:\Users\anshv\pgsql` with cluster `C:\Users\anshv\pgsql\pgdata` (`localhost:5432`, DB `daily_brew`, helper script `scripts/start_postgres.ps1`).

## Completed in Phase 3

- Generated `data/orders.csv` (1,000 rows) and `data/tickets.csv` (120 rows) preserving the 4 sample orders (`DB10231`–`DB10234`) and 2 sample tickets (`T501`, `T502`) via `scripts/generate_data.py`.
- Implemented PostgreSQL repository `backend/db.py` (`PostgresStore` with `psycopg_pool`, parameterized queries, composite/partial indexes) and `scripts/seed_postgres.py`.
- Implemented Part C logic `backend/order_service.py` and HTML/API console `backend/app.py` + `backend/templates/support.html` (`GET /`, `/api/search`, `/api/tickets/open`, `/api/products`, `/api/health`).
- Implemented Step 2 production assistant modules:
  - `backend/cache.py` (`RedisCache` when `REDIS_URL` is set, `InMemoryTTLCache` locally, rate-limiting)
  - `backend/key_shelf.py` (timeout + circuit-breaker cross-model failover across Gemini/OpenAI/Groq slots)
  - `backend/memory.py` (sliding-window + BM25 history RAG scoped by `session_id`)
  - `backend/router.py` (Store SQL vs KB BM25 vs Chat History RAG differentiation + tier routing)
  - `POST /api/chat` in `backend/app.py` with `asyncio.Semaphore` concurrency bound
- Verified live `POST /api/chat` hybrid Store SQL + KB query against real PostgreSQL and real Gemini (observed `gemini-3.5-flash` 8s timeout automatically fail over to `gemini-3.5-flash-lite` and return HTTP 200).
- Ran `.\.venv\Scripts\python.exe -m pytest -v` → **20 passed** (including live PostgreSQL integration test).

## Next recommended task

**Phase 4 — Assignment polish & Docker deployment packaging**, only after owner approval:

1. Verify all assignment PDF deliverables (`AI_NOTES.md` needs 3 real AI mistakes + 1 human override — currently has 1 mistake + 1 override; check if any genuine events remain).
2. Add `Dockerfile` and `docker-compose.yml` (FastAPI + PostgreSQL + Redis) now that Parts B & C are complete.
3. Prepare 5-minute demo walkthrough script and Loom checklist.
4. Review `git diff` and commit/push when owner approves.
