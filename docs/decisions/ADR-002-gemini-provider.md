# ADR-002 — Gemini Flash-Lite as default LLM

- **Date:** 2026-12-14
- **Status:** Accepted (confirmed `gemini-3.5-flash-lite` live on 2026-12-14)

## Context

Need a cheap `call_llm` with reported token usage. Budget well under ₹200.

## Options considered

1. Gemini Flash-Lite free tier (`google-genai`)
2. Groq Llama 3.1 8B
3. OpenAI `gpt-4o-mini`
4. Groq `openai/gpt-oss-20b`

## Decision

Option 1 as default. Options 3–4 documented as manual backups. Option 2 rejected as default.

## Reasoning

Official Gemini pricing listed Flash-Lite input/output as free of charge on the Free tier (accessed 2026-12-11). Groq’s `llama-3.1-8b-instant` is listed as Enterprise / Contact Sales on the official models page, so it is not a reliable student self-serve default. OpenAI mini is cheap enough for ~30 eval calls but is paid.

## Trade-offs

- Free-tier rate limits may slow batch eval.
- Free-tier data-use policy: content may be used to improve Google products (stated on the pricing page). Fine for fictional assignment data; not for real PHI.
- Model IDs change; Phase 1 must re-read the pricing page.

## Consequences

`.env` uses `GEMINI_API_KEY` and `GEMINI_MODEL`. Eval JSON must record the model ID and pricing date.
