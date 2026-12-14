# Daily Brew AI

Take-home implementation for a fictional D2C coffee brand. **Part B (Brew Buddy)** is mandatory. **Part C (order support tool)** is the chosen companion piece. Part A is deferred.

Assignment source: [docs/assignment/Tech-Intern-Take-home-Assignment.pdf](docs/assignment/Tech-Intern-Take-home-Assignment.pdf)

## Current status

**Phase 0 complete (documentation and git foundation).** There is no application to run yet. Do not expect a chatbot or order tool until later approved phases.

| Phase | What | Status |
| --- | --- | --- |
| 0 | Research, architecture, agent docs, git | Done (this handoff) |
| 1 | Brew Buddy baseline + eval | Not started |
| 2 | BM25 optimization + comparison | Not started |
| 3 | Order support tool | Not started |
| 4 | Tests, README 5-minute run, demo | Not started |

## How to run (under 5 minutes) — after Phase 1+

Commands will be filled when `baseline.py` and the FastAPI app exist. Planned flow:

1. Python 3.14, create `.venv`, `pip install -r requirements.txt`
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`
3. Run baseline eval, then optimized eval
4. Start the order-support UI

Until then, read [AGENTS.md](AGENTS.md), [GOALS.md](GOALS.md), and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Results (Part B)

Not measured yet. The comparison table will use a **frozen** 15-question set:

| Version | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) | Good answers (out of 15) |
| --- | --- | --- | --- | --- | --- |
| Baseline | — | — | — | — | — |
| Optimized | — | — | — | — | — |

Cost formula (to be applied to **actual** token totals):

```text
cost_per_question_usd = (avg_input / 1e6) * input_price_per_1M
                      + (avg_output / 1e6) * output_price_per_1M
cost_per_1000_inr     = cost_per_question_usd * 1000 * USD_INR
```

If evals run on Gemini **free tier**, actual spend may be ₹0. The table will still show the paid-tier equivalent using prices published on the Gemini pricing page at eval time, and will label both numbers.

## What we would do with another week

- Dubai/AED config without copy-pasting the KB (Part B bonus)
- LLM-as-judge as a second scoring pass, still keeping human labels
- Part A JSON-driven product page if the assignment still wants breadth
- Hardening: auth on the internal tool, more tests, deployment

## Agent workflow artifacts

- [AGENTS.md](AGENTS.md) — instructions for coding agents
- [AI_NOTES.md](AI_NOTES.md) — real AI mistakes (none invented; empty until they happen)
- [ai-logs/](ai-logs/README.md) — session records
- [docs/research/](docs/research/RESEARCH_REPORT.md) — sources and conclusions
