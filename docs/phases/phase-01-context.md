# Phase 01 context

Verify files directly in the repo; do not assume prior claims without checking.

## Current project state (2026-12-14)

- Branch `main` (`fbb1173`): Phase 0 docs, no-Docker local dev decision, and owner-added `UI/` folder.
- Branch `phase-1-baseline`: Phase 1 Brew Buddy baseline implemented and unit-tested locally in `.venv` (Python 3.14.2, no Docker).
- **Pending for Phase 1 completion:** `.env` with `GEMINI_API_KEY` and running `baseline.py` to generate real `results_baseline.json` metrics. Also awaiting GitHub remote URL to `git push`.

## Completed in Phase 1 so far

- Confirmed `gemini-2.5-flash-lite` pricing/availability ($0.10 / 1M input, $0.40 / 1M output, Free tier available) and `google-genai==3.9.0` usage metadata fields (`prompt_token_count`, `candidates_token_count`, `thoughts_token_count`).
- Created `.venv`, installed and pinned `requirements.txt`.
- Populated `kb/kb-001.txt` … `kb/kb-018.txt` (5 verbatim PDF entries + 13 extras; removed `kb/README.md` so `glob.glob("kb/*")` in starter `baseline.py` only reads KB files).
- Created `backend/llm.py` (`call_llm(system, user)`) and `baseline.py` (faithful to PDF starter, UTF-8 safe JSON output).
- Froze 15 questions in `eval/questions.txt` and one-line expected criteria in `eval/expected.md`.
- Added unit tests in `tests/test_phase1_baseline.py` (6 passing with mocked Gemini client).

## Blockers / Pending human input

1. **GitHub remote URL:** `gh` CLI is not installed and no git remote is configured (`git remote -v` is empty). Provide the repository URL to push `main` and `phase-1-baseline`.
2. **`GEMINI_API_KEY` in `.env`:** Required to execute `.\.venv\Scripts\python.exe baseline.py` and record real `results_baseline.json` tokens, latency, and hand-scored quality (`good/15`).
