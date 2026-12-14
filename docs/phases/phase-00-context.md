# Phase 00 context

Use this file at the start of the next session. **Verify the repo**; do not assume this text is still true.

## Current project state (2026-12-14)

Phase 0 documentation and git foundation are in place. **No Brew Buddy code, no order tool, no dependencies installed in this project, no git commit.**

## Completed work

- Read assignment PDF; locked Part B + Part C (not A)
- Research notes and ADRs
- Agent operating docs (`AGENTS.md`, `GOALS.md`, `PLANS.md`, `PROMPTS.md`, `AI_NOTES.md`)
- Architecture, SRS, API (planned), database (planned), security, testing
- `.gitignore`, `.env.example`, `requirements.txt` (uninstalled)
- `git init` (no commits)
- Assignment PDF copied into the repo

## Important file locations

| What | Path |
| --- | --- |
| Assignment PDF | `docs/assignment/Tech-Intern-Take-home-Assignment.pdf` |
| Agent rules | `AGENTS.md` |
| Research | `docs/research/` |
| ADRs | `docs/decisions/` |
| Build log | `docs/BUILD_LOG.md` |

## Technical decisions

- Python 3.14 + FastAPI HTML for Part C
- Gemini Flash-Lite via `google-genai`; confirm model ID at Phase 1
- BM25 as the Part B optimization
- SQLite for orders
- No Redis / vector DB / Next.js for assignment phases

## Known bugs

None in application code (none exists).

## Unfinished work

- Phase 1–4 (entire product)
- GitHub remote, commits (owner must approve)
- Gemini key in `.env` (not created; do not commit secrets)
- `AI_NOTES.md` still empty of events (correct)

## Tests last executed and actual results

No pytest. Phase 0 checks:

- Workspace previously empty; now contains documentation files
- `git init` succeeded
- PDF copy exists under `docs/assignment/`

## Next recommended task

**Phase 1 — Brew Buddy baseline**, only after explicit owner approval:

1. Owner creates Google AI Studio key and `.env`
2. Add kb-001…kb-005 plus 10–15 extras
3. Recreate `baseline.py` from the PDF (do not “improve” it)
4. Implement `call_llm` with provider token usage
5. Write 15 questions + expected criteria
6. Run baseline eval and save actual JSON

## Pending human approval

- Phase 1 implementation
- Any `git commit` or `git push`
- Confirm Gemini vs a preferred backup provider
- Confirm a Gemini API key exists
