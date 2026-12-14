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

### Event — 2026-12-14 — Loading Curtain Lag & Interior Cutout Visibility

- **Task:** Redesigned startup curtain (`UI/src/components/BrandIntroCurtain.jsx`) per owner UI reviews
- **Agent suggestion:** Built an SVG `<mask>` curtain with `requestAnimationFrame` updating React `useState` every frame and giant `160vmax` wall panels (`will-change: transform`) plus translucent glass fill inside the coffee bean.
- **Why it was incorrect or suboptimal:** The interior glass fill partially veiled the backed website inside the bean window, and per-frame React reconciliations + massive `160vmax` GPU textures + SVG mask rasterization caused startup frame lag right while Three.js `FluidShaderBackground` initialized.
- **How it was detected:** Direct owner visual testing of startup frame pacing and visibility through the bean window.
- **Decision:** Follow owner direction to remove the interior glass sheet, keep a solid `#000000` middle roast crease across the open window, and eliminate startup lag.
- **Fix:** Rewrote `BrandIntroCurtain.jsx` onto a lightweight 1×-viewport 2D `<canvas>` using `destination-out` to punch a clean transparent bean window (`#000000` crease dividing it), eliminating per-frame React state updates and adding a `110ms` settle cushion before shrinking from viewport-exceeding max to compact min size with `DAILY BREW` revealed beneath.
- **Verification evidence:** `Push-Location UI; npm run build; Pop-Location` → `✓ 1963 modules transformed` (`vite build` exit 0).
- **Lesson learned:** Never animate `useState` or giant `160vmax` DOM compositing layers during WebGL/Three.js startup; use single-viewport 2D `<canvas>` compositing when cutting dynamic holes over live DOM content.

### Event — 2026-12-14 — TestClient Lifespan State & Keyword-Only Showcase Builder

- **Task:** Automated API tests for order lifecycle (`ship` / `deliver` / `return`), notifications, and newsletter email guard (`tests/test_phase4_email_auth.py`)
- **Agent suggestion:** Initial tests invoked `client.post(...)` directly on bare `TestClient(app)` without a `with` context manager and passed positional args to `_build_newsletter_showcase_message(...)`.
- **Why it was incorrect or suboptimal:** FastAPI's `lifespan` initializes `app.state.cache` on context entry; without `with client:`, rate-limited routes raised `AttributeError: 'State' object has no attribute 'cache'`. `_build_newsletter_showcase_message` also enforces keyword-only parameters (`*`).
- **How it was detected:** `.\.venv\Scripts\python.exe -m pytest -v` failed on those 2 new tests while 28 existing tests passed.
- **Decision:** Wrap `TestClient(app)` in `with raw_client as client:` and call `_build_newsletter_showcase_message` with explicit keyword arguments plus MIME body inspection (`get_body(preferencelist=('html',))`).
- **Fix:** Updated `tests/test_phase4_email_auth.py`.
- **Verification evidence:** `.\.venv\Scripts\python.exe -m pytest -v` → `30 passed, 1 warning`.
- **Lesson learned:** Always enter `TestClient` as a context manager when testing FastAPI apps that rely on `lifespan` state setup.

### Event — 2026-12-14 — Git Push TLS Root Error Under Session Proxy (`schannel` vs `GIT_SSL_CAINFO`)

- **Task:** Push committed branch `phase-1-baseline` to GitHub (`origin`)
- **Agent suggestion:** Default `git push origin phase-1-baseline` uses Git for Windows' `http.sslBackend=schannel`.
- **Why it was incorrect or suboptimal:** Under the local HTTPS proxy (`127.0.0.1:50303`), `schannel` ignores the session `GIT_SSL_CAINFO` PEM bundle and failed with `SEC_E_UNTRUSTED_ROOT`.
- **How it was detected:** `git push origin phase-1-baseline` exited 1 with `schannel: SEC_E_UNTRUSTED_ROOT`; inspected `GIT_SSL_CAINFO` environment variable and Git config.
- **Decision:** Use `-c http.sslBackend=openssl` per push invocation so Git validates TLS against the sanctioned `GIT_SSL_CAINFO` CA bundle without weakening TLS verification (`sslVerify` stays enabled).
- **Fix:** Executed `git -c http.sslBackend=openssl push origin phase-1-baseline`.
- **Verification evidence:** Push succeeded (`c4e536b..2647954 phase-1-baseline -> phase-1-baseline`).
- **Lesson learned:** When `GIT_SSL_CAINFO` is provided on Windows behind a proxy, `http.sslBackend=openssl` respects the PEM bundle where `schannel` does not.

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

### Override — 2026-12-14 — Deferred Docker, Split Auth Flows, Address Book & Payment Checkout

- **Task:** Development workflow & customer account architecture
- **Agent suggestion:** Earlier plans proposed Docker early and started with a combined login/profile flow, single address field, and static order cards.
- **Owner reviews & decisions:**
  1. Defer Docker until Parts B/C and storefront workflows stabilize locally so edits and reviews remain fast.
  2. Separate **Log In** and **Sign Up** flows (`CustomerLoginPage.jsx`) with instant redirect/notice when trying to log in with an unregistered email.
  3. Build full **User Info** (`CustomerProfilePage.jsx`) with multiple saved delivery addresses (`customer_addresses`), editable PIN code, and checkout payment selection (`OrderBagDrawer.jsx`).
- **Impact:** Updated `CustomerLoginPage.jsx`, `CustomerProfilePage.jsx`, `OrderBagDrawer.jsx`, `backend/db.py`, and `backend/auth_routes.py`.

### Override — 2026-12-14 — Full-Window Brew Buddy UX, Cup/Bean Parity, Bag Visibility & Chat Ordering

- **Task:** Storefront item controls and Brew Buddy AI assistant (`BrewBuddyPage.jsx`, `router.py`, storefront cards)
- **Agent / Prior Setup:** Initial storefront cards placed "View 360°" overlays near cart buttons, lacked `- qty +` quantity controls on items, and Brew Buddy lacked full cup details, live date awareness, real multi-session chat history, and product visuals on chat orders.
- **Owner reviews & decisions:**
  1. Remove obstructive `View 360°` buttons over cup pricing/cart controls; add distinct animated `Add to Cart` + `- qty +` steppers and scrollable full-window Order Bag (`OrderBagDrawer.jsx`).
  2. Expand Brew Buddy UI to full-window workspace (`BrewBuddyPage.jsx`), replace dummy history with live PostgreSQL chat session persistence, answer current date/cup/bean questions accurately, and display **ordered product images & details** directly in Order History (`CustomerOrdersPage.jsx`) and when ordering through Brew Buddy chat (`catalogResolver.js`).
- **Impact:** Created `UI/src/utils/catalogResolver.js`; updated `BrewBuddyPage.jsx`, `CustomerOrdersPage.jsx`, `App.jsx`, storefront card sections, and `backend/router.py`.

### Override — 2026-12-14 — Order Lifecycle, 10m/2m Windows, Newsletter Email-Match Guard & Master-Detail Studio UI

- **Task:** Order tracking polish, Morning Drop newsletter, Notification UI, Loading curtain, and Browser Favicon
- **Agent / Prior Setup:** Earlier designs used plain stacked order cards, basic dark notification toasts, placeholder loading bars/equalizers, and an open newsletter box.
- **Owner reviews & decisions:**
  1. Implement live **10-minute prep timeline** (moving left-to-right with elapsed time) + **2-minute order note edit & cancel cutoff**, plus complete **`packed` → `shipped` → `delivered` → `returned`** actions with return reason tracking (`CustomerOrdersPage.jsx`, `backend/auth_routes.py`, `backend/db.py`).
  2. Enforce **strict email equality** between the newsletter input and logged-in customer email (`403` and zero emails sent on mismatch), keep the subscribed email inside the box with an **Unsubscribe** toggle, and send a styled HTML catalog showcase email featuring inline product images, specialties, and ₹ prices (`backend/email_service.py`, `ReviewsLocationsFooterSection.jsx`).
  3. Persist timestamped notifications (`user_notifications`), surface a luminous Bell Drawer + Floating Toast (`NotificationBellMenu.jsx`, `NotificationBanner.jsx`, `notificationTemplates.js`), and upgrade Order History into a high-contrast **Master-Detail Order Studio** with stacked item thumbnails & spotlight pedestals (`CustomerOrdersPage.jsx`).
  4. Replace the loading curtain with a lag-free transparent 2D `<canvas>` coffee-bean aperture over `#000000` with a `#000000` center crease and `DAILY BREW` reveal (`BrandIntroCurtain.jsx`), and apply the owner-supplied `Morning Brew est 2015` circular emblem as browser favicon (`UI/public/favicon.png`, `UI/public/favicon.ico`, `UI/index.html`).
- **Impact:** Verified with `.\.venv\Scripts\python.exe -m pytest -v` (`30 passed`) and `Push-Location UI; npm run build; Pop-Location` (`1964 modules`).

### Override — 2026-12-14 — OpenRouter Backup, Custom Craft Coffee Studio, Luminous Notifications, Visual Story Cinema & Spotlight Menu

- **Task:** Final pre-submission storefront visual polish and multi-provider LLM resilience
- **Owner reviews & decisions:**
  1. Add **OpenRouter (`openrouter-backup`, `openrouter/free`)** as an authenticated OpenAI-compatible failover slot in `backend/key_shelf.py` alongside `gemini-fast` and `gemini-strong`.
  2. Replace static/text-only storefront sections with interactive visual experiences:
     - **Clear Luminous Notification Banner & Bell Menu** (`NotificationBanner.jsx`, `NotificationBellMenu.jsx`, `notificationTemplates.js`).
     - **Interactive 5-Step Custom Craft Coffee Studio** (`CraftAndOriginsSection.jsx`) synced with 360° vessel colorways and direct bag checkout.
     - **4-Chapter Story Cinema & Visual Experience Vignettes** (`ExperienceAndSpotlightSection.jsx`) + **Visual Spotlight Menu Cards** (`StickyMenuSection.jsx`) resolving real product photography per item instead of stale tab fallbacks.
     - **Global Search Modal** (`CatalogSearchModal.jsx`), **`localStorage` Bag Persistence + `BREW15`/`DAILY10` Promo Codes** (`OrderBagDrawer.jsx`), and **Community Review Composer** (`ReviewsLocationsFooterSection.jsx`).
- **Impact:** Verified with `.\.venv\Scripts\python.exe -m pytest -v` (`31 passed`) and `Push-Location UI; npm run build; Pop-Location` (`1965 modules`).

### Key Shelf Architecture — 2026-12-15 — Prompt-Based Key Alternation & Multi-Layer Fallback System

- **Concept & Engineering Goal:** Avoid hitting per-key RPM/TPM rate limits or latency stalls in production while reserving stronger reasoning models for complex/sensitive customer queries.
- **How Keys & Models Alternate by User Prompt (`backend/router.py` + `backend/key_shelf.py`):**
  1. **Prompt Intent & Complexity Routing (`AssistantRouter.select_routing_strategy`):**
     - **Complex / Sensitive (`strong` tier):** Medical safety queries (`kb-003`), angry/refund complaints, Hinglish queries, hybrid `Store SQL + KB` questions, or prompts longer than 25 words route to `strong` (`gemini-3.5-flash`).
     - **Exploration / Craft (`prompt-alternating-craft`):** Open-ended recommendation, flavor comparison, and pairing prompts avoid locking to a single provider and alternate smoothly across available slots.
     - **Simple Factual / Lookup (`fast` tier):** Price, SKU availability, or short order lookups use `fast` (`gemini-3.5-flash-lite`) for lowest latency and token cost.
  2. **Multi-Key Pool Rotation (`_parse_key_pool` + `KeyShelf.ordered_slots`):**
     - `KeyShelf` automatically discovers single and comma-separated key pools from `.env` (`GEMINI_API_KEY`, `GEMINI_API_KEYS`, `GEMINI_API_KEY_ALT`, plus optional `OPENROUTER_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY`), registering distinct slots (`gemini-fast`, `gemini-fast-alt-2`, `gemini-strong`, `openrouter-backup`, etc.) without ever exposing keys in diagnostics or logs.
     - On each request, `ordered_slots()` hashes the user prompt + round-robin counter (`_rr_counter`) to rotate starting keys within the active tier so consecutive requests and different prompts alternate cleanly across keys.
- **4-Stage Automatic Fallback System:**
  1. **Same-Tier Alternate Key Failover:** On timeout (`LLM_FAST_TIMEOUT_S` / `LLM_STRONG_TIMEOUT_S`), `429`, or `5xx`, the failing slot enters a circuit-breaker cooldown (`_unhealthy_until`) and immediately tries the next alternating key in the same tier.
  2. **Cross-Tier Escalation:** If fast-tier slots fail, traffic cascades to `strong` (`gemini-strong`).
  3. **Cross-Provider Backup:** If Gemini quota/service fails, requests fall back transparently to `openrouter-backup` (`openrouter/free`), `groq-backup`, or `openai-backup`.
  4. **Deterministic No-Hallucination Local Fallback:** If all remote keys are exhausted (`RuntimeError`), `AssistantRouter.handle_chat()` returns verified `Store SQL` facts or top BM25 `KB` entries (`slot_used="fallback"`, `model_used="deterministic-fallback"`).
- **Verified:** Added `test_key_shelf_multi_key_alternation_and_prompt_routing` in `tests/test_phase3_assistant.py`.
