# TECHNOLOGY_DECISIONS.md

How research became the assignment architecture. Full ADRs live in [docs/decisions/](../decisions/).

## Decision summary

| Topic | Decision | Rejected | Why |
| --- | --- | --- | --- |
| Language | Python | TypeScript/Node as primary | Assignment ships Python baseline; one language for B and C |
| Web | FastAPI + HTML templates | Next.js + separate API | Extra JS toolchain is not needed for an internal tool |
| LLM | Gemini Flash-Lite (`google-genai`) | Groq Llama 8B, OpenAI as default | Free-tier Flash-Lite listed; Groq 8B is enterprise-gated |
| Retrieval | BM25 `rank-bm25` | Embeddings / Chroma / FAISS | KB is tiny; embeddings add cost and moving parts |
| Skip-LLM | Optional secondary for order-status phrases | Caching as the only optimization | Retrieval is the clearer cost win vs full-KB baseline |
| Data | SQLite from CSV | CSV-only pandas scans; PostgreSQL | Matches Part C bonus; enough for 1e5 row discussion |
| Cache/queue | None | Redis | No concurrent job system in the assignment |
| Runtime / Packaging | Local Python `.venv` (no Docker during dev) | Docker during active dev | Fast edit/review cycles for short timeline; Docker deferred to post-B/C deployment |
| Secrets | `.env` | Frontend keys; encrypted vault | Vault is Phase 6 Key Shelf |

## Practical architecture (not enterprise)

One Python repo. Part B is CLI eval scripts plus a shared `call_llm`. Part C is a small FastAPI app over SQLite. Metrics are JSON files, not a telemetry platform.

## Cost reporting policy

1. Always print **provider-reported** token counts.
2. Always state the **model ID** and **pricing page date**.
3. If free tier: actual INR ≈ 0; still compute paid-equivalent INR with a dated USD/INR rate.
4. Never invent averages.

## Model ID lock procedure (Phase 1)

Before the first eval batch:

1. Open https://ai.google.dev/gemini-api/docs/pricing
2. Confirm a Flash-Lite ID still lists Free of charge
3. Set `GEMINI_MODEL` in `.env`
4. Record the ID in the eval JSON metadata
