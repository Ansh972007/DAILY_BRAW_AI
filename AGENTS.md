# AGENTS.md — Daily Brew AI

Read this file before changing any code. The human project owner is the final decision-maker. Do not start a new phase without explicit approval.

## Project overview

Daily Brew is a fictional D2C coffee company used in a take-home assignment. The assignment-critical deliverables are:

- **Part B (mandatory):** Brew Buddy, an AI customer assistant. Preserve the supplied baseline, connect an LLM, evaluate 15 questions, and implement at least one cost/quality optimization with honest measurements.
- **Part C (chosen over Part A):** an internal “Where is my order?” tool with ~1,000 sample orders, search, suggested replies, and flags.

Source of truth: [docs/assignment/Tech-Intern-Take-home-Assignment.pdf](docs/assignment/Tech-Intern-Take-home-Assignment.pdf). Do not invent or silently change requirements.

Larger customer/owner portals, RAG platforms, Key Shelf, and multi-provider routing are **Phase 5–6**. They must not delay Parts B and C.

## Repository structure

```text
daily-brew-ai/
  AGENTS.md, README.md, GOALS.md, PLANS.md, PROMPTS.md, AI_NOTES.md
  .env.example, .gitignore, requirements.txt
  ai-logs/                 authentic session records (redact secrets)
  docs/                    SRS, architecture, API, DB, security, testing
  docs/assignment/         original take-home PDF
  docs/research/           research report, decisions, references
  docs/decisions/          ADRs
  docs/phases/             per-phase context for the next session
  kb/                      knowledge-base entries (Phase 1)
  eval/                    questions, expected answers, result artifacts (Phase 1–2)
  data/                    sample CSV and generated orders (Phase 3)
  scripts/                 generators and eval runners (later phases)
  backend/                 FastAPI app (Phase 3) and shared LLM helper (Phase 1)
  tests/                   automated tests (from Phase 1 onward)
```

## Technology stack (locked for assignment phases)

| Layer | Choice | Why |
| --- | --- | --- |
| Language | Python 3.14 | Matches assignment “Python or TypeScript”; local toolchain already has it |
| LLM | Google Gemini Flash-Lite via `google-genai` | Free-tier input/output listed for Flash-Lite; stay under ₹200 |
| Retrieval | BM25 (`rank-bm25`) | ~15–20 KB docs; no embeddings or vector DB needed |
| Part C API/UI | FastAPI + server-rendered HTML (+ optional Vite `UI/` storefront) | One API runtime; Postgres-backed Part C + customer phone auth |
| Data | PostgreSQL 17 (`psycopg_pool`) loaded from CSV | Owner override (2026-12-14) over SQLite for concurrent writes; B-tree indexes |
| Email Auth | SMTP Email OTP (`smtplib` + HMAC-SHA256) | Backend-only 6-digit OTPs, 5-min expiry, `HttpOnly` sessions (`EMAIL_AUTH_ENABLED=true` via `.env`) |
| Secrets | `.env` (gitignored) | Keys never in frontend or repo |

Not in assignment scope: Redis, Next.js, vector search, multi-provider live routing.

Confirm the exact `GEMINI_MODEL` ID against current Gemini docs before the first paid or quota-consuming eval.

## Coding conventions

- Professional English in code, filenames, comments, commits, and docs.
- Keep `baseline.py` structurally faithful to the assignment starter. Do not “clean up” the baseline to make optimization easier.
- `call_llm(system, user)` must return `(answer_text, input_tokens, output_tokens)` and use **provider-reported** usage when the API returns it.
- Prefer small, testable functions. No unrelated refactors.
- Parameterized SQL only. Validate and bound API inputs.
- Do not log API keys, full customer PII dumps, or raw secrets.

## Setup and execution (current: Phase 0)

Phase 0 has **no application to run**. After Phase 1:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env   # then add GEMINI_API_KEY
```

Exact eval and server commands will be added when those scripts exist.

## Testing requirements

A feature is not done until tests have been **executed** and results recorded.

- Part B: same 15-question set for baseline and optimized; record tokens, latency, cost formula, hand-scored good/15.
- Part C: phone, order ID, AWB search; newest-first; all supported statuses; editable suggested replies; 7-day shipped flag; multiple open tickets; missing/duplicate records.
- Never fabricate token counts, costs, latency, or scores.
- Never mark a test passed without running it.

## Security requirements

- Keys only in `.env`. `.env.example` has names, not values.
- Never expose keys to frontend code.
- Do not send real customer messages or mutate external order systems.
- Suggested replies stay local and editable.
- Medical questions: no medical advice; follow kb-003 and recommend a qualified doctor.
- Unknown answers: say so; offer support escalation. Do not hallucinate.
- Ask the owner before deleting data, adding paid services, pushing, or deploying.

## Git workflow

- `main`: stable, reviewed work.
- Feature branches per phase (`phase-0-foundation`, `phase-1-baseline`, …).
- Do not commit, push, or amend unless the owner explicitly asks.
- Never use destructive git commands without asking.
- Review `git diff` for secrets before any commit.

## Documentation rules

- Update README, architecture, and phase context when behavior changes.
- Log meaningful work in `ai-logs/` and `docs/BUILD_LOG.md`.
- `AI_NOTES.md` records **only real** AI mistakes and human overrides. Do not invent examples.
- Phase context files must be accurate enough for the next session to verify the repo instead of trusting prior claims.

## Scope boundaries

**In scope now:** Phase 0 documentation and git foundation.

**In scope after later approvals:** Parts B and C as specified in the PDF.

**Out of scope until Phase 5+:** product storefront, owner dashboard, Key Shelf, customer memory, multi-provider fallback as a product, Part A product page.

## Human approval requirements

- Do not begin implementation of a phase without approval of that phase’s plan.
- Silence is not approval.
- Stop after the approved phase. Do not automatically start the next one.

## Definition of Done (per phase)

1. Approved requirements implemented.
2. Relevant tests actually run (or N/A documented for docs-only phases).
3. Results recorded.
4. Separate review performed.
5. Critical issues fixed or explicitly accepted.
6. Docs and AI logs updated honestly.
7. Git diff reviewed; no secrets.
8. Owner receives a handoff and the agent **stops**.
