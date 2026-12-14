# Phase 02 context

Verify files directly in the repo; do not assume prior claims without checking.

## Current project state (2026-12-14)

- Phase 1 (`baseline.py`) and Phase 2 (`optimized.py` + `backend/retriever.py`) are both `done` and evaluated on the same frozen 15 questions (`eval/questions.txt`) using `gemini-3.5-flash-lite`.
- `baseline.py` and `kb/kb-001.txt`…`kb-005.txt` remain completely intact.

## Completed in Phase 2

- Added `backend/retriever.py` (`BM25Retriever` using `rank-bm25`, lightweight stopword filtering, query-side Hinglish/domain synonyms, and a medical-term safety gate guaranteeing `kb-003`).
- Added `optimized.py` (BM25 top-3 retrieval) and `scripts/compare_eval.py`.
- Added Dubai multi-region config example in `config/regions.json` and documented it in `README.md` (Part B bonus B14).
- Ran `.\.venv\Scripts\python.exe optimized.py` and compared against `results_baseline.json`:
  - Baseline: `1,338.40` avg in, `40.13` avg out, `0.81s` avg latency, `₹46.36 / 1,000` paid equiv (`₹0.00` Free tier), `15/15` good.
  - Optimized: `276.07` avg in (`-79.4%`), `46.13` avg out, `0.64s` avg latency (`-21.0%`), `₹18.31 / 1,000` paid equiv (`-60.5%`, `₹0.00` Free tier), `15/15` good.
- Added `tests/test_phase2_optimized.py`.

## Next recommended task

**Phase 3 — Order support tool (Part C)**, only after owner approval:

1. Seed `data/orders.csv` (~1,000 realistic rows grown from the 4 PDF sample rows) and `data/tickets.csv`.
2. Load into SQLite with indexes (`order_id`, `customer_phone`, `awb`, `created_at`, `ticket_status`).
3. Build FastAPI + server-rendered HTML UI (`backend/app.py`) for phone/order ID/AWB search (newest first), open tickets with editable suggested replies by status, and >7-day shipped + multi-open-ticket flags.
4. Add pytest / FastAPI TestClient coverage.

## Pending human approval

- Approval to begin Phase 3 (Order support tool)
- Git commit/push instructions when ready
