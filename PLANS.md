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

- **Status:** `in_progress` (approved 2026-12-14; running locally without Docker)
- **Depends on:** Phase 0; Gemini API key
- **Work:** KB (5 supplied + 10–15 extra); `baseline.py`; `call_llm`; `eval/questions.txt`; `eval/expected.md`; run baseline eval; save `results_baseline.json`
- **Acceptance:** 15 measured baseline answers with provider token counts and latency; medical/off-topic rules encoded in prompt + KB
- **Risks:** rate limits; Python 3.14 package issues; usage metadata field names

### Phase 2 — Brew Buddy optimization

- **Status:** `not_started`
- **Depends on:** Phase 1 eval set frozen
- **Work:** BM25 top-2/3 retrieval (primary); optional deterministic skip for clear order-status questions; same 15 questions; comparison table; hand scoring
- **Acceptance:** README table filled with **actual** numbers; cost formula; quality not silently worse without explanation
- **Risks:** Hinglish token mismatch; retrieval dropping the safety KB entry

### Phase 3 — Order support tool

- **Status:** `not_started`
- **Depends on:** sample CSV in the PDF
- **Work:** generate ~1,000 orders; SQLite + indexes; search; ticket suggested replies; flags; FastAPI HTML UI
- **Acceptance:** all Part C behaviors demoable; no external send; scale paragraph in README
- **Risks:** unrealistic generated data; timezone/date “today” for 7-day flag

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
