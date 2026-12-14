# Build log

Chronological record of meaningful work. Do not invent commands or results.

## 2026-12-11 — Discovery (read-only)

- **Task ID:** DISC-001
- **Phase:** 0 (planning only; no repo files)
- **Objective:** Read assignment PDF; inspect empty workspace; research providers
- **Status:** done (plan presented; no implementation)
- **Changed files:** none in `DAILY_BREW_AI`
- **Commands:** listed workspace (empty); read PDF from Downloads; web research of Gemini/Groq/OpenAI/BM25
- **Test results:** N/A
- **Review:** Assignment PDF is source of truth; Groq 8B not a self-serve default
- **Blockers:** empty repo; no Gemini key confirmed
- **Next:** owner approval for Phase 0 docs

## 2026-12-14 — Phase 0 documentation bootstrap

- **Task ID:** P0-001
- **Phase:** 0
- **Objective:** Create documentation foundation, git init, copy assignment PDF; no application feature code
- **Status:** done
- **Changed files:** see Phase 0 handoff in `docs/phases/phase-00-context.md`
- **Commands:**
  - `git init` — empty repo initialized at `DAILY_BREW_AI/.git`
  - Copied `Tech Intern Take-home Assignment.pdf` → `docs/assignment/Tech-Intern-Take-home-Assignment.pdf`
  - Wrote markdown/docs listed in the phase context
- **Test results:** no application tests (docs-only phase). PDF copy present on disk.
- **Review:** no `baseline.py`, no KB entries, no FastAPI app, no `pip install`, no commit
- **Blockers:** Gemini API key still needed before Phase 1
- **Next:** owner approval for Phase 1 (Brew Buddy baseline)

## 2026-12-14 — Repo baseline commit + Phase 1 implementation (awaiting API key for live eval)

- **Task ID:** P1-001
- **Phase:** 1 (`in_progress`)
- **Objective:** Record no-Docker dev correction, commit Phase 0 + `UI/` on `main`, branch `phase-1-baseline`, set up `.venv`, build KB + `baseline.py` + `backend/llm.py` + 15-question eval set + unit tests
- **Status:** `in_progress` (code & unit tests passing; live Gemini eval blocked on `.env` `GEMINI_API_KEY`; push blocked on GitHub remote URL)
- **Changed files:**
  - `docs/research/TECHNOLOGY_DECISIONS.md`, `PLANS.md` (no-Docker dev decision; Phase 1 `in_progress`)
  - `requirements.txt` (pinned versions after Python 3.14.2 install)
  - `kb/kb-001.txt` … `kb/kb-018.txt` (5 verbatim PDF entries + 13 extras; removed `kb/README.md` so `glob("kb/*")` in starter `baseline.py` only reads KB files)
  - `backend/__init__.py`, `backend/llm.py`, `baseline.py`
  - `eval/questions.txt`, `eval/expected.md`
  - `tests/test_phase1_baseline.py`
  - `README.md`, `backend/README.md`, `eval/README.md`, `tests/README.md`, `docs/phases/phase-01-context.md`, `ai-logs/implementation/2026-12-14-phase-01-baseline.md`
- **Commands:**
  - `git config core.longpaths true` (resolved Windows MAX_PATH error on long filename in `UI/cup/`)
  - `git commit` on `main` (`fbb1173`), `git checkout -b phase-1-baseline`
  - `python -m venv .venv` and `pip install -r requirements.txt` on Python 3.14.2
  - `.\.venv\Scripts\python.exe -m pytest -v` → `6 passed in 1.03s`
- **Test results:** 6 mocked/unit tests passed (`tests/test_phase1_baseline.py`). No live Gemini eval run yet (`.env` / `GEMINI_API_KEY` absent).
- **Blockers:**
  - GitHub remote URL not configured (`gh` CLI not installed; `git remote -v` empty)
  - `.env` with `GEMINI_API_KEY` needed before running `baseline.py` for `results_baseline.json`
- **Next:** User provides GitHub remote URL to push, and adds `GEMINI_API_KEY` to `.env` so `baseline.py` can be executed for real baseline measurements.
