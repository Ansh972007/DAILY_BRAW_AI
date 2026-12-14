# Software Requirements Specification

Derived from the take-home PDF. Owner vision features that are **not** in the PDF are listed as future.

## 1. Actors

- **Customer** (Part B): asks Brew Buddy questions. No login in assignment scope.
- **Support agent** (Part C): searches orders and edits suggested replies. No real send.
- **Project owner / evaluator**: runs evals, reads README, watches the demo.

## 2. Functional requirements

### Part B — Brew Buddy

| ID | Requirement | Priority |
| --- | --- | --- |
| B1 | Store KB entries as files under `/kb`, including kb-001…kb-005 exactly as supplied | Must |
| B2 | Add 10–15 additional realistic entries (brewing, storage, caffeine, products, offers, orders) | Must |
| B3 | Ship `baseline.py` matching the assignment starter (full KB in every prompt) | Must |
| B4 | `call_llm` returns `(answer_text, input_tokens, output_tokens)` using provider usage | Must |
| B5 | 15 questions in `eval/questions.txt` covering medical (1–2), off-topic, angry, 2 Hinglish, unknown | Must |
| B6 | One-line expected criteria per question in `eval/expected.md` | Must |
| B7 | At least one optimization: retrieval (chosen) | Must |
| B8 | Measure baseline vs optimized on the **same** 15 questions | Must |
| B9 | README table: avg in/out tokens, est. cost/1000 (₹), latency, good/15; cost formula | Must |
| B10 | No medical advice; defer to a doctor | Must |
| B11 | Unknown: admit uncertainty and offer support | Must |
| B12 | Off-topic: politely state Daily Brew scope | Must |
| B13 | Hinglish: understand and answer without changing facts | Must |
| B14 | Dubai multi-country note/config | Bonus |

### Part C — Order support

| ID | Requirement | Priority |
| --- | --- | --- |
| C1 | Grow orders to ~1,000 realistic rows from the sample schema | Must |
| C2 | Search by phone, order ID, or AWB | Must |
| C3 | Show that customer’s orders newest first | Must |
| C4 | For each open ticket: latest order + suggested reply by status (packed/shipped/delivered/returned) | Must |
| C5 | Agent can edit the suggested reply; no actual send | Must |
| C6 | Flag shipped >7 days and not delivered | Must |
| C7 | Flag customers with more than one open ticket | Must |
| C8 | Simple web UI | Must (chosen over CLI) |
| C9 | README: 1 lakh orders, indexes/structures | Must |
| C10 | SQLite | Bonus (chosen) |

### Process / repo

| ID | Requirement | Priority |
| --- | --- | --- |
| P1 | AGENTS.md, ai-logs, AI_NOTES (real events), README | Must |
| P2 | Keys in `.env`; `.env.example` placeholders only | Must |
| P3 | Total API spend well under ₹200 | Must |

## 3. Non-functional

- Honest measurement; no fabricated metrics.
- Runnable locally on Windows with Python 3.14.
- Demoable in ≤5 minutes of video.
- Internal tool is not production-hardened (no claim otherwise).

## 4. Out of scope (assignment)

Part A product page; customer storefront; owner BI; Key Shelf; live multi-provider router; sending courier/WhatsApp messages.
