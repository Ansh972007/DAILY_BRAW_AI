# ARCHITECTURE.md

Assignment-first. No Redis, vector DB, or Next.js in Phases 1–4.

## Component responsibilities

| Component | Responsibility | Phase |
| --- | --- | --- |
| `kb/*.md` or `kb/*.txt` | Canonical knowledge snippets | 1 |
| `baseline.py` | Naive full-KB assistant (preserve starter) | 1 |
| `call_llm()` | Gemini request; return text + provider tokens | 1 |
| `eval/` | Frozen questions, expected criteria, JSON results | 1–2 |
| BM25 retriever | Select top 2–3 KB chunks for the optimized path | 2 |
| Optional intent skip | Fixed “handover to support” for clear order-status asks | 2 |
| CSV generator | ~1,000 orders + tickets | 3 |
| SQLite | Indexed order/ticket store | 3 |
| FastAPI + HTML | Search, tickets, flags, editable reply | 3 |

## Request / data flow

```mermaid
flowchart TD
  subgraph brewBuddy [Brew Buddy]
    UserQ[Question] --> Path{Path}
    Path -->|baseline| LoadAll[Load entire kb/]
    Path -->|optimized| BM25[BM25 top-k]
    LoadAll --> Prompt[SYSTEM_PROMPT plus KB]
    BM25 --> Prompt
    Prompt --> Gemini[Gemini call_llm]
    Gemini --> Result[answer tokens latency]
  end
  subgraph orderTool [Order support]
    Agent[Support agent] --> HTTP[FastAPI]
    HTTP --> SQLite[(SQLite)]
    HTTP --> Templates[HTML: search tickets flags]
  end
```

Baseline always concatenates every KB file, matching the starter. Optimized never silently changes `baseline.py`; it is a separate module.

## Security boundaries

- Browser/HTML never receives `GEMINI_API_KEY`.
- LLM and DB stay on the server process.
- Suggested replies are rendered for editing only; no outbound webhook.
- Logs must not print keys or full prompt dumps that include secrets.

## Technology trade-offs

See [docs/research/TECHNOLOGY_DECISIONS.md](research/TECHNOLOGY_DECISIONS.md) and ADRs.

## Future extension points (not implemented)

- Provider interface behind `call_llm` so OpenAI/Groq can be swapped.
- Country config for Dubai (currency, delivery SLAs, language).
- Auth middleware on FastAPI for a real internal tool.
