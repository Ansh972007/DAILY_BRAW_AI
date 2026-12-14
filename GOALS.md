# GOALS.md

## Project objectives

Deliver a working, honestly measured Daily Brew take-home that demonstrates:

1. Directing AI coding tools rather than blindly generating code.
2. Building on the supplied Brew Buddy baseline instead of replacing it.
3. Measuring cost and quality with a fixed evaluation set.
4. A practical internal order-support tool on realistic sample data.
5. Clear reasoning the owner can defend in a live review.

## Assignment requirements (from the PDF)

Time window: 5 days from receipt. Expected effort: 12–15 hours.

Submit:

- GitHub repo (public or shared)
- 5-minute Loom / screen recording
- AI session logs (`ai-logs/`)
- `AGENTS.md` or `CLAUDE.md`
- `AI_NOTES.md` (3 real AI mistakes + 1 human override)
- `README.md` (run in under 5 minutes, results, next-week plan)

API spend: well under ₹200. Keys out of git.

**Part B is mandatory. Then either Part A or Part C.** This project chooses **Part B + Part C**.

## Mandatory deliverables

### Part B — Brew Buddy

- `/kb` with kb-001…kb-005 plus 10–15 realistic extra entries
- `baseline.py` copied from the assignment (whole KB every call)
- `call_llm()` returns `(answer_text, input_tokens, output_tokens)` using provider usage
- 15 eval questions including medical, off-topic, angry, 2 Hinglish, unknown-KB
- Expected-answer criteria for each question
- At least one optimization (retrieval chosen)
- Baseline vs optimized table with tokens, cost/1,000 questions, latency, good/15
- Cost formula shown; numbers not fabricated
- Medical-safety and no-hallucination behavior

### Part C — Order support tool

- ~1,000 realistic orders grown from the sample CSV
- Search by phone, order ID, AWB; customer orders newest first
- Open tickets: latest order + editable suggested reply by status
- Flags: shipped >7 days not delivered; >1 open ticket per customer
- Simple web UI
- README note on 100,000-order search (indexes / data structures); SQLite used

## Success criteria

- It runs and does what the README claims.
- Numbers are measured, not invented.
- The owner understands the code and the choices.
- AI tools were used and checked; mistakes are recorded honestly.
- Starter code and sample data were preserved and extended.

## Non-goals (assignment window)

- Part A product page (unless spare time after B+C are Done)
- Full customer portal, cart, reviews, bilingual product UX
- Owner analytics dashboard, inventory CMS, Key Shelf
- Vector RAG platform, customer memory with consent productization
- Live multi-provider failover as a production feature
- Sending real WhatsApp/email or changing courier systems
- Claiming production readiness

## Future possibilities (Phase 5–6)

Documented in [PLANS.md](PLANS.md). Do not start them until Parts B and C meet Definition of Done.
