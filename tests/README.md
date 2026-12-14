# tests/

Automated `pytest` suite (mocked/local unit tests; no live Gemini API calls).

- `test_phase1_baseline.py` — validates `kb/` entries, `eval/questions.txt` & `eval/expected.md`, `baseline.py` contract, and `backend/llm.py` token extraction / error handling / rate-limit retries.
