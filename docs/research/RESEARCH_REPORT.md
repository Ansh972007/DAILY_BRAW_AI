# RESEARCH_REPORT.md

Access date for all items unless noted: **2026-12-11** (discovery session). Workspace re-verified **2026-12-14** during Phase 0 file creation.

Distinction: **Fact** = stated by a primary source. **Assumption** = not verified on this machine’s live API account. **Recommendation** = engineering choice.

## 1. Requirements analysis

**Source:** [docs/assignment/Tech-Intern-Take-home-Assignment.pdf](../assignment/Tech-Intern-Take-home-Assignment.pdf) (local copy of `C:\Users\anshv\Downloads\Tech Intern Take-home Assignment.pdf`).

**Facts:**

- 5-day window, 12–15 hours expected.
- Submit GitHub link, ≤5 min recording, AI logs, `AGENTS.md`/`CLAUDE.md`, `AI_NOTES.md`, `README.md`.
- Part B mandatory; then **either** Part A **or** Part C.
- Baseline must be kept; `call_llm` returns text + input/output tokens from the provider when available.
- Spend well under ₹200; keys in `.env`.
- Scoring cares about honest measurement and understanding, not finishing everything.

**Recommendation:** Implement B + C. Defer A and product portals.

## 2. Official docs — stack

| Area | Fact | Source |
| --- | --- | --- |
| FastAPI | Python ASGI web framework; pytest-friendly TestClient | https://fastapi.tiangolo.com/ |
| SQLite | File DB; `CREATE INDEX`; included in Python stdlib via `sqlite3` | https://www.sqlite.org/docs.html |
| Gemini Python SDK | `google-genai` is the current client package on PyPI | https://pypi.org/project/google-genai/ |
| Gemini usage | Responses expose token usage metadata (field names to confirm at implement time) | https://ai.google.dev/gemini-api/docs |

**Assumption:** Exact usage attribute path (`usage_metadata.prompt_token_count` vs newer names) will be confirmed with one live call in Phase 1.

## 3. API pricing and token reporting

| Provider | Fact (accessed 2026-12-11) | Source |
| --- | --- | --- |
| Gemini Free | Several Flash / Flash-Lite models list input and output as **Free of charge** on Free tier | https://ai.google.dev/gemini-api/docs/pricing |
| Gemini 2.5 Flash-Lite paid | $0.10 / 1M input (text), $0.40 / 1M output (pricing page at access time) | same |
| Gemini 3.5 Flash-Lite paid | $0.30 / 1M input, $2.50 / 1M output | same |
| Groq `llama-3.1-8b-instant` | Listed **Enterprise / Contact Sales**, not a reliable self-serve cheap default | https://console.groq.com/docs/models |
| Groq `openai/gpt-oss-20b` | $0.17 input / $0.36 output per 1M (Developer plan table) | same |
| OpenAI `gpt-4o-mini` | $0.15 / $0.60 per 1M input/output | https://developers.openai.com/api/docs/pricing |

**Recommendation:** Default Gemini Flash-Lite on free tier. Report **actual spend** and a **paid-equivalent** estimate. Do not claim free usage is “unlimited.”

**Assumption:** Owner’s Google AI Studio project is on Free tier. Unverified until first API call.

## 4. RAG / retrieval for a small KB

**Fact:** Okapi BM25 is a lexical ranker. The `rank-bm25` library implements in-memory BM25 without embeddings ([GitHub dorianbrown/rank_bm25](https://github.com/dorianbrown/rank_bm25)).

**Fact:** For ~20 short documents, scanning all docs per query is acceptable; production inverted indexes are unnecessary at this size.

**Recommendation:** BM25 top-2/3 as the required “at least one” optimization. Skip vector DBs until a retrieval eval shows BM25 failing (Hinglish is the main risk). Mitigate Hinglish with synonym tokens in KB metadata, not a second model.

## 5. LLM routing and fallback

**Fact:** Assignment allows any cheap provider. Multi-key “unlimited quota” is false and must not be claimed.

**Recommendation for assignment:** single provider (Gemini). Document a **manual** fallback (OpenAI mini or Groq gpt-oss-20b) in architecture; do not implement live routers until Phase 6.

## 6. Secure credential storage

**Facts / standard practice:** environment variables; never commit `.env`; never ship keys to browsers.

**Recommendation:** `.env` + `.env.example`. No encryption-at-rest product (Key Shelf) in assignment phases — that is Phase 6.

## 7. Database indexing and order search

**Facts:** SQLite B-tree indexes make equality lookup on `order_id` (PK), `awb`, and `customer_phone` O(log n) rather than full-table scans ([SQLite query planner](https://www.sqlite.org/optoverview.html)).

**Recommendation:** Load CSV into SQLite; index phone, awb, created_at, ticket (phone, status). README will explain the 1-lakh-order case with these indexes.

## 8. AI coding-agent documentation

**Fact:** Assignment requires `AGENTS.md`/`CLAUDE.md`, `/ai-logs`, `AI_NOTES.md` with 3 real mistakes + 1 override.

**Recommendation:** Contemporaneous logs; native transcripts when available; never invent conversations or scores.

## 9. Testing, evaluation, observability

**Recommendation:** pytest for retrieval, search, flags, reply templates. Part B quality is **human-scored** (PDF allows this). Record wall-clock latency around `call_llm`. Persist JSON result files.

## 10. Deployment for a student project

**Facts:** Assignment asks for a GitHub repo and a recording, not a production deploy.

**Recommendation:** Local run is enough. Optional later: Docker or a free PaaS. Do not spend assignment hours on hosting.

## Local environment (verified 2026-12-11 / 14)

- Windows 10, Python 3.14.2, Node 24.11.1, Docker 29.6.1, Git 2.52.0
- Workspace started **empty**; no prior Daily Brew code
- PyPI latest seen: fastapi 0.167.0, google-genai 3.9.0, groq 1.7.0

No packages were installed for this project during Phase 0.
