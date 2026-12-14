# TESTING.md

Phase 0 has no application tests. Planned evidence format for later phases:

```text
Requirement:
Implementation:
Test case:
Command:
Actual result:
Expected result:
Pass/fail:
Limitations:
```

## Part B (Phases 1–2)

- Freeze `eval/questions.txt` before optimized runs.
- Run baseline and optimized with the same model ID when comparing, unless routing is the experiment (it is not the primary one).
- Persist `results_baseline.json` and `results_optimized.json`.
- Hand-score against `eval/expected.md`. Record the scorer (human owner or implementer) and date.
- Unit tests (no API): KB loader, BM25 top-k size, medical prompt contains the safety instruction, skip-LLM detector if implemented.

## Part C (Phase 3)

Pytest (and/or FastAPI TestClient):

- Search by phone, order_id, AWB
- Newest-first
- Each status’s suggested reply
- Editable field is returned as text (not auto-sent)
- Shipped >7 days and not delivered is flagged (pin a clock/date in tests)
- Two open tickets for one phone
- Missing AWB / duplicate phones in sample

## Commands (to be filled when tests exist)

```bash
pytest -q
```

Phase 0 verification that was actually run:

```text
git init
Copy assignment PDF into docs/assignment/
Directory listing of created documentation files
```
