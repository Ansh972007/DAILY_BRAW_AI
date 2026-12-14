# ADR-004 — PostgreSQL (superseding SQLite for Part C & Production Store)

- **Date:** 2026-12-14
- **Status:** Superseded by Owner Decision (PostgreSQL selected over SQLite)

## Context

Phase 0 initially selected SQLite for Part C (`ADR-004`), expecting single-user local assignment usage. However, the project owner plans multi-user concurrent API traffic (assistant + order support + chat history + store data) and wants PostgreSQL from Step 1 to avoid SQLite single-writer lock contention and schema migration later.

## Options considered

1. SQLite with WAL mode locally, migrate to PostgreSQL at deployment
2. PostgreSQL directly from Step 1 via `psycopg` + `psycopg_pool` + `DATABASE_URL`

## Decision

Option 2 (Owner Override, 2026-12-14).

## Reasoning

- Eliminates single-writer database lock contention under concurrent multi-user FastAPI threads.
- Supports partial indexes, `TIMESTAMPTZ`, `BIGSERIAL`, and production connection pooling (`psycopg_pool`) without rewriting SQL later.
- Pairs cleanly with Redis hot-read caching (`backend/cache.py`).

## Consequences

- `psycopg[binary]` and `psycopg-pool` replace stdlib `sqlite3` in `backend/db.py`.
- `.env` defines `DATABASE_URL` pointing to local PostgreSQL (`localhost:5432`) during dev and containerized PostgreSQL at deployment time.
