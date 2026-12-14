# ADR-004 — SQLite for the order support tool

- **Date:** 2026-12-14
- **Status:** Accepted

## Context

Part C starts from CSV. The PDF asks how search would work at 1 lakh orders and marks SQLite as a bonus.

## Options considered

1. Pandas/CSV linear scan
2. SQLite with indexes
3. PostgreSQL

## Decision

Option 2. Keep CSV as the seed/export.

## Reasoning

CSV scan is enough for 1,000 rows but makes the 1-lakh answer weak. SQLite is zero-ops on Windows and matches the bonus. PostgreSQL is extra operations for no assignment benefit.

## Trade-offs

- Need a load script from CSV to SQLite.
- Concurrent writers are not a goal.

## Consequences

Indexes documented in `docs/DATABASE.md`. Generated `.sqlite` files are gitignored; generators are committed.
