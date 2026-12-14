# PLANS.md

Status key: `not_started` | `in_progress` | `blocked` | `done`

## Priority

Assignment-critical work (Phases 0–4) always beats product-vision work (Phases 5–6).

## Phases

### Phase 0 — Discovery and project foundation

- **Status:** `done` (2026-12-14)
- **Depends on:** assignment PDF
- **Work:** inspect PDF and empty workspace; research; SRS; architecture; AGENTS/GOALS/PLANS; git init; research docs
- **Acceptance:** owner can point to exact PDF requirements, locked stack, and next phase plan; no application feature code yet
- **Risks:** empty repo; Gemini model IDs change; scope creep into portals

### Phase 1 — Brew Buddy baseline

- **Status:** `done` (2026-12-14; local `.venv` without Docker)
- **Depends on:** Phase 0; Gemini API key
- **Work:** KB (5 supplied + 13 extra); `baseline.py`; `call_llm`; `eval/questions.txt`; `eval/expected.md`; run baseline eval; save `results_baseline.json`
- **Acceptance:** 15 measured baseline answers with provider token counts and latency (`avg_in=1338.40`, `avg_out=40.13`, `avg_lat=0.81s`, `15/15` good); medical/off-topic rules encoded in prompt + KB
- **Risks:** rate limits; Python 3.14 package issues; usage metadata field names

### Phase 2 — Brew Buddy optimization

- **Status:** `done` (2026-12-14; local `.venv` without Docker)
- **Depends on:** Phase 1 eval set frozen
- **Work:** BM25 top-3 retrieval (`backend/retriever.py`, `optimized.py`) with Hinglish synonyms & medical safety gate; same 15 questions; comparison script (`scripts/compare_eval.py`); Dubai multi-region config (`config/regions.json`)
- **Acceptance:** README table filled with **actual** numbers (`avg_in=276.07` vs `1338.40`, `est_cost=₹18.31` vs `₹46.36`, `avg_lat=0.64s` vs `0.81s`, `15/15` good); cost formula; zero quality loss
- **Risks:** Hinglish token mismatch; retrieval dropping the safety KB entry (mitigated & tested)

### Phase 3 — Order support tool & Assistant production backend

- **Status:** `done` (2026-12-14; PostgreSQL 17 local + FastAPI, without Docker)
- **Depends on:** sample CSV in the PDF; owner override to use PostgreSQL over SQLite
- **Work:** generated `data/orders.csv` (1,000 rows) + `data/tickets.csv` (120 rows); PostgreSQL schema + indexes (`backend/db.py`, `scripts/seed_postgres.py`); FastAPI HTML UI (`backend/app.py`, `backend/templates/support.html`); Key Shelf failover (`backend/key_shelf.py`); History RAG (`backend/memory.py`); Store SQL/KB router (`backend/router.py`); Redis-ready cache (`backend/cache.py`)
- **Acceptance:** all Part C behaviors + concurrency/failover/SQL-vs-RAG verified (`20 passed` in pytest including live Postgres); scale note in README
- **Risks:** unrealistic generated data; timezone/date “today” for 7-day flag (pinned in tests)

### Phase 4 — Assignment polish

- **Status:** `not_started`
- **Depends on:** Phases 1–3
- **Work:** tests, error handling, 5-minute README, demo script, Loom checklist, verify deliverables, AI_NOTES from real events
- **Acceptance:** Definition of Done for assignment submission (except owner-only Loom recording)

### Phase 5 — Expanded customer and owner platform

- **Status:** `not_started` (locked until assignment Done)
- **Work:** storefront, product pages, cart demo, owner dashboard — **not** this assignment

### Phase 6 — Advanced AI platform

- **Status:** `not_started` (locked until assignment Done)
- **Work:** product RAG, customer memory, provider router, Key Shelf, BI

## Dependencies (critical path)

```text
Phase 0 → Phase 1 → Phase 2
                ↘
Phase 0 → Phase 3 → Phase 4 → (submit)
Phase 5/6 only after Phase 4 Done
```

Phase 1 and Phase 3 can be sequential in this repo to keep one agent from conflicting; do not interleave large edits.

## Effort budget

Target 12–15 hours total. Phase 0 should stay ~2–3 hours of reading/writing. Do not spend the budget on Phase 5 chrome.

## Open risks

| Risk | Mitigation | Owner |
| --- | --- | --- |
| No Gemini key yet | Phase 1 blocked until key exists | Human |
| Free-tier rate limits | Retry/backoff in eval runner | Agent (Phase 1) |
| Groq cheap 8B not self-serve | Gemini default; Groq is backup only | Decided |
| Invented AI_NOTES | Leave empty until real events | Both |
| Docker rebuild slowdowns | Local `.venv` dev for B+C; Docker only at deployment | Owner (2026-12-14) |
