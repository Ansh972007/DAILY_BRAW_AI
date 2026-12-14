# eval/

Frozen evaluation set for Part B.

- `questions.txt` — 15 questions covering brewing, storage, caffeine, products, offers, orders, 2 medical, 1 off-topic, 1 angry customer, 2 Hinglish, and 1 unknown-KB question.
- `expected.md` — one-line good-answer criteria for each of the 15 questions.

`baseline.py` writes `results_baseline.json` at the repo root (gitignored). Phase 2 optimized eval must use this exact same `eval/questions.txt`.
