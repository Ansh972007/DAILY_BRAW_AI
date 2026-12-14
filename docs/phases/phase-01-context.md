# Phase 01 context

Verify files directly in the repo; do not assume prior claims without checking.

## Current project state (2026-12-14)

- Branch `main` (`fbb1173`): Phase 0 docs, no-Docker local dev decision, and owner-added `UI/` folder.
- Branch `phase-1-baseline`: Phase 1 Brew Buddy baseline complete (`done`), including live 15-question evaluation on `gemini-3.5-flash-lite` (Free tier) and passing unit tests.
- `.env` and `results_baseline.json` exist locally and are gitignored.

## Completed in Phase 1

- Verified owner's Google AI Studio key in gitignored `.env`.
- Caught `gemini-2.5-flash-lite` `404 NOT_FOUND` on new keys during single-call smoke test; switched default to `gemini-3.5-flash-lite` (`$0.30/1M` input, `$2.50/1M` output paid-tier; Free tier ₹0) and logged the real event in `AI_NOTES.md`.
- Executed `.\.venv\Scripts\python.exe baseline.py` across all 15 frozen questions (`eval/questions.txt`), saving `results_baseline.json`:
  - Avg input tokens: `1,338.40`
  - Avg output tokens: `40.13`
  - Avg latency: `0.81s`
  - Est. paid-tier cost / 1,000 questions: `₹46.36` (`USD_INR = 92.38`); actual Free-tier spend: `₹0.00`
  - Good answers: `15 / 15` (scored against `eval/expected.md`)
- Updated `README.md`, `PLANS.md`, `AI_NOTES.md`, `docs/BUILD_LOG.md`, and `docs/decisions/ADR-002-gemini-provider.md`.
- Unit tests (`.\.venv\Scripts\python.exe -m pytest -v`) pass (`6 passed`).

## Next recommended task

**Phase 2 — Brew Buddy optimization**, only after owner approval:

1. Implement BM25 (`rank-bm25`) top-2/3 KB retrieval in a separate optimized module (keeping `baseline.py` untouched).
2. Run the exact same 15 questions in `eval/questions.txt` and write `results_optimized.json`.
3. Fill the `Optimized` row in `README.md` and compare tokens, latency, cost/1,000, and quality (`good/15`).

## Pending human approval

- Commit updated Phase 1 docs/results changes on `phase-1-baseline` (and push once GitHub remote URL is provided)
- Approval to begin Phase 2 (BM25 optimization)
