# eval/

Frozen evaluation set for Part B. **Empty in Phase 0.**

Phase 1 will add:

- `questions.txt` — 15 questions (medical, off-topic, angry, 2 Hinglish, unknown)
- `expected.md` — one-line good-answer criteria each

Phase 1–2 will write result JSON (gitignored if they contain nothing secret, but large runs can stay local): baseline vs optimized must use this same question file.
