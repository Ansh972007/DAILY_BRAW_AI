# AI_NOTES.md

The assignment requires **three genuine** places where an AI suggestion was wrong or suboptimal, plus **one genuine** decision made against an AI suggestion.

This file is updated only when those events actually happen. Entries below are **not** invented.

## Template (copy when a real event occurs)

### Event — {date} — {task}

- **Task:**
- **Agent suggestion:**
- **Why it was incorrect or suboptimal:**
- **How it was detected:**
- **Decision:**
- **Fix:**
- **Verification evidence:** (command + actual result)
- **Lesson learned:**

---

## Logged events

### Event — 2026-12-14 — Default Gemini model ID (`gemini-2.5-flash-lite` 404 for new API keys)

- **Task:** Phase 1 live smoke test for `backend/llm.py` and `baseline.py`
- **Agent suggestion:** Phase 0 research and initial Phase 1 config defaulted `GEMINI_MODEL` to `gemini-2.5-flash-lite`.
- **Why it was incorrect or suboptimal:** On the owner's new Google AI Studio key, the Gemini API returned `404 NOT_FOUND`: `models/gemini-2.5-flash-lite is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite`.
- **How it was detected:** Running a single-question live smoke test (`baseline.answer(...)`) before launching the 15-question batch eval.
- **Decision:** Switch default `GEMINI_MODEL` in `.env`, `.env.example`, `backend/llm.py`, and unit tests to `gemini-3.5-flash-lite` and re-verify paid-tier pricing ($0.30/1M input, $2.50/1M output; Free tier ₹0).
- **Fix:** Updated `DEFAULT_GEMINI_MODEL` in `backend/llm.py`, `.env.example`, `.env`, and `tests/test_phase1_baseline.py`.
- **Verification evidence:** `.\.venv\Scripts\python.exe baseline.py` → `done: 15 questions`; `.\.venv\Scripts\python.exe -m pytest -v` → `6 passed`.
- **Lesson learned:** Never assume a model ID from prior docs still accepts new project keys—always run a 1-call live smoke test before batch evaluation.

### Event — 2026-12-14 — `CovaPillButton` rendered `<a href="#menu">` for `type="submit"` login buttons

- **Task:** End-to-end audit of Email OTP form submission from UI to SMTP backend
- **Agent suggestion:** Earlier `CustomerLoginPage.jsx` passed `<CovaPillButton type="submit" label="..." />` assuming `CovaPillButton` forwarded HTML button props.
- **Why it was incorrect or suboptimal:** `UI/src/components/MotionPrimitives.jsx` only branched on `if (onClick)` to render a `<button>`, falling back to `<a href={href || '#menu'}>` otherwise — so clicking "SEND EMAIL OTP" or "VERIFY & SIGN IN" navigated to `#menu` instead of submitting the form or calling the API.
- **How it was detected:** End-to-end inspection of `CustomerLoginPage.jsx` alongside `MotionPrimitives.jsx`.
- **Decision:** Extend `CovaPillButton` to support `type`, `disabled`, and `loading` (with animated spinner) and render a real `<button>` whenever `onClick` or `type` is provided.
- **Fix:** Updated `UI/src/components/MotionPrimitives.jsx`, `UI/src/components/CustomerLoginPage.jsx`, `UI/src/components/NotificationBanner.jsx`, `UI/src/components/CustomerDashboard.jsx`, and `UI/src/App.jsx`.
- **Verification evidence:** `tests/test_phase4_email_auth.py` checks `MotionPrimitives.jsx` button rendering and `Push-Location UI; npm run build; Pop-Location` compiles all modules cleanly.
- **Lesson learned:** Never assume reusable UI primitives forward standard `<button>` props like `type="submit"` without reading the primitive implementation.

## Human override of an AI suggestion

### Override — 2026-12-14 — PostgreSQL instead of SQLite for Part C & Assistant Store

- **Task:** Selecting the relational database for Part C (Order Support) and multi-user chat/product storage
- **Agent suggestion:** Phase 0 (`ADR-004`) and the Phase 3 plan recommended SQLite (with WAL mode locally) as zero-ops for Windows and the assignment bonus, deferring PostgreSQL until Docker deployment.
- **Owner decision:** Switch directly to **PostgreSQL** starting in Step 1 (`Phase 3`) instead of building on SQLite first.
- **Why:** In multi-user production traffic, SQLite's single-writer concurrency model can become a write bottleneck or fail under concurrent load; building directly on PostgreSQL avoids migrating schemas/queries later.
- **Impact:** Updated `docs/decisions/ADR-004-sqlite-part-c.md` and `docs/DATABASE.md` to use PostgreSQL (`psycopg` + `DATABASE_URL`).

### Override — 2026-12-14 — Switch Customer Auth from Twilio SMS OTP to SMTP Email OTP

- **Task:** Customer storefront (`UI/`) authentication and verification
- **Agent / Prior Setup:** Initial Phase 4 implementation built Twilio Lookup v2 + Verify v2 SMS OTP (`twilio` SDK).
- **Owner decision:** Drop Twilio SMS OTP completely and replace customer registration/login with **SMTP Email OTP** verification (`smtplib` + salted HMAC-SHA256 hashes in PostgreSQL), without altering or deleting the owner's external Twilio account.
- **Impact:** Removed `twilio` dependency and Twilio auth modules/docs; implemented `backend/email_config.py`, `backend/email_service.py`, `backend/auth_routes.py`, `email_otp_challenges` table, updated `UI/` login/dashboard/navbar components, added mock + live-Postgres tests (`tests/test_phase4_email_auth.py`), and added `scripts/test_smtp_live.py`.
