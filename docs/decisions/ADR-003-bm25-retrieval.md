# ADR-003 — BM25 retrieval as the Part B optimization

- **Date:** 2026-12-14
- **Status:** Accepted

## Context

The baseline pastes the whole KB every time. The PDF requires at least one of: retrieval, model routing, skip-LLM, caching.

## Options considered

1. BM25 / keyword top-2/3
2. Embedding vector search
3. Model routing (small vs large)
4. Skip LLM for order-status
5. Response cache

## Decision

Primary: option 1. Secondary if cheap: option 4 for high-precision order-status phrases.

## Reasoning

The KB will be ~15–20 short docs. Lexical retrieval cuts input tokens (the expensive part of the baseline) with no embedding API cost. Routing needs two models and a classifier. Caching helps repeats but the 15 eval questions are mostly unique. Skip-LLM is valuable but only covers one question type; retrieval covers brewing, storage, offers, etc.

## Trade-offs

- Hinglish queries may miss English-only tokens — mitigate with synonyms on entries.
- Must always retrieve the health-safety entry for medical questions (boost or keyword gate).

## Consequences

`rank-bm25` is an intended dependency. Vector DBs are out of assignment scope.
