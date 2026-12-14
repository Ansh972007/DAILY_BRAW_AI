# Phase 1 Implementation Log — 2026-12-14

## Summary

- Recorded the owner's direction to build locally without Docker during active development (deferring Docker to deployment after Parts B & C).
- Enabled `core.longpaths true` in local `.git/config` after `git add -n .` hit a Windows MAX_PATH error on a long filename in `UI/cup/`.
- Committed Phase 0 foundation + `UI/` on `main` (`fbb1173`) and created branch `phase-1-baseline`.
- Created Python 3.14.2 `.venv`, installed `requirements.txt`, verified `google-genai==3.9.0` `GenerateContentResponseUsageMetadata` fields (`prompt_token_count`, `candidates_token_count`, `thoughts_token_count`), and pinned versions in `requirements.txt`.
- Added 18 KB entries (`kb/kb-001.txt` … `kb/kb-018.txt`, removing `kb/README.md` so `glob("kb/*")` only reads KB entries), `backend/llm.py`, `baseline.py`, `eval/questions.txt`, `eval/expected.md`, and `tests/test_phase1_baseline.py`.

## Verification

- `.\.venv\Scripts\python.exe -m pytest -v` → 6 passed (mocked Gemini client; no live API calls because `.env` / `GEMINI_API_KEY` is not yet configured).
- Checked `git remote -v` (empty) and `gh --version` (not installed); push to GitHub deferred until remote URL is supplied.
