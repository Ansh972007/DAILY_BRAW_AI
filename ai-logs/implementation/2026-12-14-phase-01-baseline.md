# Phase 1 Implementation Log — 2026-12-14

## Summary

- Recorded the owner's direction to build locally without Docker during active development (deferring Docker to deployment after Parts B & C).
- Enabled `core.longpaths true` in local `.git/config` after `git add -n .` hit a Windows MAX_PATH error on a long filename in `UI/cup/`.
- Committed Phase 0 foundation + `UI/` on `main` (`fbb1173`) and created branch `phase-1-baseline`.
- Created Python 3.14.2 `.venv`, installed `requirements.txt`, verified `google-genai==3.9.0` `GenerateContentResponseUsageMetadata` fields (`prompt_token_count`, `candidates_token_count`, `thoughts_token_count`), and pinned versions in `requirements.txt`.
- Added 18 KB entries (`kb/kb-001.txt` … `kb/kb-018.txt`, removing `kb/README.md` so `glob("kb/*")` only reads KB entries), `backend/llm.py`, `baseline.py`, `eval/questions.txt`, `eval/expected.md`, and `tests/test_phase1_baseline.py`.

## Verification

- `.\.venv\Scripts\python.exe -m pytest -v` → 6 passed (mocked Gemini client; no live API calls in unit tests).
- Checked `git remote -v` (empty) and `gh --version` (not installed); push to GitHub deferred until remote URL is supplied.

## Live Evaluation Run (2026-12-14)

- Created gitignored `.env` (`git check-ignore -v .env` verified) with owner's Google AI Studio key.
- Initial 1-call smoke test with `gemini-2.5-flash-lite` failed with `404 NOT_FOUND` (`no longer available to new users`, recommended `gemini-3.5-flash-lite`). Recorded in `AI_NOTES.md`.
- Updated default model to `gemini-3.5-flash-lite` across `.env`, `.env.example`, `backend/llm.py`, and `tests/test_phase1_baseline.py`.
- Smoke test with `gemini-3.5-flash-lite` passed (`1337` input tokens, `15` output tokens, `1.75s`).
- Ran `.\.venv\Scripts\python.exe baseline.py` → `done: 15 questions` (`avg_in=1338.40`, `avg_out=40.13`, `avg_lat=0.81s`, paid-tier equiv `₹46.36/1000` at `$0.30/$2.50` per 1M and `₹92.38/USD`, actual Free-tier spend `₹0.00`, `15/15` good against `eval/expected.md`).

