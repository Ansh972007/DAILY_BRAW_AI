# Phase 2 Implementation Log — 2026-12-14

## Summary

- Implemented `backend/retriever.py` using `rank-bm25` (`BM25Okapi`) with a small stopword set, query-side Hinglish/domain synonym expansion (keeping `kb-001`…`kb-005` verbatim), and a medical safety gate that guarantees `kb-003` is included for health/pregnancy/heart/medication queries.
- Verified top-3 retrieval across all 15 frozen questions before calling the LLM; off-topic Q6 ("Who won the IPL last season?") retrieved `0` KB entries, while Q1–Q5 and Q7–Q15 retrieved their target KB entries.
- Implemented `optimized.py`, `scripts/compare_eval.py`, `config/regions.json` (Dubai/AED multi-country bonus), and `tests/test_phase2_optimized.py`.

## Verification

- `.\.venv\Scripts\python.exe -m pytest -v` → 10 passed.
- `.\.venv\Scripts\python.exe optimized.py` → `done: 15 questions`.
- `.\.venv\Scripts\python.exe scripts/compare_eval.py` → Baseline (`1338.40` in, `40.13` out, `0.81s`, `₹46.36/1000`) vs Optimized (`276.07` in, `46.13` out, `0.64s`, `₹18.31/1000`), `15/15` good answers on both.
