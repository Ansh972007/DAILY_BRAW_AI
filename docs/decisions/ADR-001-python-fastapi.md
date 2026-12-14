# ADR-001 — Python and FastAPI

- **Date:** 2026-12-14
- **Status:** Accepted (assignment phases)

## Context

The PDF allows any language; Python or TypeScript/Node are easiest. The starter code is Python. The owner wants Part B and Part C.

## Options considered

1. Python-only: baseline scripts + FastAPI HTML for Part C
2. Next.js frontend + Python API
3. TypeScript throughout, rewrite baseline in Node

## Decision

Option 1.

## Reasoning

The baseline must be preserved, not rewritten in another language. A second frontend runtime does not help the 12–15 hour budget. FastAPI can serve a simple internal page without a JS build.

## Trade-offs

- UI will look simple compared to a React storefront (acceptable; Part A is deferred).
- Python 3.14 is new; pin dependencies after a smoke test.

## Consequences

`backend/` will host FastAPI in Phase 3. Part B stays CLI-first.
