# Build log

Chronological record of meaningful work. Do not invent commands or results.

## 2026-12-11 — Discovery (read-only)

- **Task ID:** DISC-001
- **Phase:** 0 (planning only; no repo files)
- **Objective:** Read assignment PDF; inspect empty workspace; research providers
- **Status:** done (plan presented; no implementation)
- **Changed files:** none in `DAILY_BREW_AI`
- **Commands:** listed workspace (empty); read PDF from Downloads; web research of Gemini/Groq/OpenAI/BM25
- **Test results:** N/A
- **Review:** Assignment PDF is source of truth; Groq 8B not a self-serve default
- **Blockers:** empty repo; no Gemini key confirmed
- **Next:** owner approval for Phase 0 docs

## 2026-12-14 — Phase 0 documentation bootstrap

- **Task ID:** P0-001
- **Phase:** 0
- **Objective:** Create documentation foundation, git init, copy assignment PDF; no application feature code
- **Status:** done
- **Changed files:** see Phase 0 handoff in `docs/phases/phase-00-context.md`
- **Commands:**
  - `git init` — empty repo initialized at `DAILY_BREW_AI/.git`
  - Copied `Tech Intern Take-home Assignment.pdf` → `docs/assignment/Tech-Intern-Take-home-Assignment.pdf`
  - Wrote markdown/docs listed in the phase context
- **Test results:** no application tests (docs-only phase). PDF copy present on disk.
- **Review:** no `baseline.py`, no KB entries, no FastAPI app, no `pip install`, no commit
- **Blockers:** Gemini API key still needed before Phase 1
- **Next:** owner approval for Phase 1 (Brew Buddy baseline)

## 2026-12-14 — Repo baseline commit + Phase 1 implementation (awaiting API key for live eval)

- **Task ID:** P1-001
- **Phase:** 1 (`in_progress`)
- **Objective:** Record no-Docker dev correction, commit Phase 0 + `UI/` on `main`, branch `phase-1-baseline`, set up `.venv`, build KB + `baseline.py` + `backend/llm.py` + 15-question eval set + unit tests
- **Status:** `in_progress` (code & unit tests passing; live Gemini eval blocked on `.env` `GEMINI_API_KEY`; push blocked on GitHub remote URL)
- **Changed files:**
  - `docs/research/TECHNOLOGY_DECISIONS.md`, `PLANS.md` (no-Docker dev decision; Phase 1 `in_progress`)
  - `requirements.txt` (pinned versions after Python 3.14.2 install)
  - `kb/kb-001.txt` … `kb/kb-018.txt` (5 verbatim PDF entries + 13 extras; removed `kb/README.md` so `glob("kb/*")` in starter `baseline.py` only reads KB files)
  - `backend/__init__.py`, `backend/llm.py`, `baseline.py`
  - `eval/questions.txt`, `eval/expected.md`
  - `tests/test_phase1_baseline.py`
  - `README.md`, `backend/README.md`, `eval/README.md`, `tests/README.md`, `docs/phases/phase-01-context.md`, `ai-logs/implementation/2026-12-14-phase-01-baseline.md`
- **Commands:**
  - `git config core.longpaths true` (resolved Windows MAX_PATH error on long filename in `UI/cup/`)
  - `git commit` on `main` (`fbb1173`), `git checkout -b phase-1-baseline`
  - `python -m venv .venv` and `pip install -r requirements.txt` on Python 3.14.2
  - `.\.venv\Scripts\python.exe -m pytest -v` → `6 passed in 1.03s`
- **Test results:** 6 mocked/unit tests passed (`tests/test_phase1_baseline.py`). No live Gemini eval run yet (`.env` / `GEMINI_API_KEY` absent).
- **Blockers:**
  - GitHub remote URL not configured (`gh` CLI not installed; `git remote -v` empty)
  - `.env` with `GEMINI_API_KEY` needed before running `baseline.py` for `results_baseline.json`
- **Next:** User provides GitHub remote URL to push, and adds `GEMINI_API_KEY` to `.env` so `baseline.py` can be executed for real baseline measurements.

## 2026-12-14 — Phase 1 live baseline eval complete (`gemini-3.5-flash-lite`)

- **Task ID:** P1-002
- **Phase:** 1 (`done`)
- **Objective:** Configure gitignored `.env`, verify key on a 1-call smoke test, run 15-question `baseline.py` eval, and record real baseline numbers
- **Status:** `done`
- **Changed files:** `.env` (gitignored, not committed), `.env.example`, `backend/llm.py`, `tests/test_phase1_baseline.py`, `README.md`, `PLANS.md`, `AI_NOTES.md`, `docs/decisions/ADR-002-gemini-provider.md`, `docs/phases/phase-01-context.md`, `ai-logs/implementation/2026-12-14-phase-01-baseline.md`, `results_baseline.json` (gitignored)
- **Commands:**
  - `git check-ignore -v .env` → `.gitignore:1:.env .env`
  - Single-call smoke test with `gemini-2.5-flash-lite` → `404 NOT_FOUND` (no longer available to new users; recommended `gemini-3.5-flash-lite`)
  - Single-call smoke test with `gemini-3.5-flash-lite` → succeeded (`1337` in, `15` out, `1.75s`)
  - `.\.venv\Scripts\python.exe baseline.py` → `done: 15 questions` (`avg_in=1338.40`, `avg_out=40.13`, `avg_lat=0.81s`, paid-tier equiv `₹46.36 / 1,000` at `$0.30/$2.50` per 1M and `₹92.38/USD`, Free tier actual `₹0.00`, `15/15` good)
  - `.\.venv\Scripts\python.exe -m pytest -v` → `6 passed`
- **Blockers:** GitHub remote URL still needed if user wants to `git push`.
- **Next:** Await owner approval to begin Phase 2 (BM25 optimization + comparison).

## 2026-12-14 — Phase 2 BM25 optimization + comparison complete

- **Task ID:** P2-001
- **Phase:** 2 (`done`)
- **Objective:** Implement BM25 top-3 KB retrieval with Hinglish synonym expansion and medical safety gate, evaluate on the frozen 15 questions, and compare against `baseline.py`
- **Status:** `done`
- **Changed files:** `backend/retriever.py`, `optimized.py`, `scripts/compare_eval.py`, `config/regions.json`, `tests/test_phase2_optimized.py`, `README.md`, `PLANS.md`, `docs/BUILD_LOG.md`, `docs/phases/phase-02-context.md`, `ai-logs/implementation/2026-12-14-phase-02-optimization.md`, `results_optimized.json` (gitignored)
- **Commands:**
  - `.\.venv\Scripts\python.exe -m pytest -v` → `10 passed in 1.02s`
  - `.\.venv\Scripts\python.exe optimized.py` → `done: 15 questions`
  - `.\.venv\Scripts\python.exe scripts/compare_eval.py` → Baseline (`avg_in=1338.40`, `avg_out=40.13`, `avg_lat=0.81s`, `₹46.36/1000`) vs Optimized (`avg_in=276.07`, `avg_out=46.13`, `avg_lat=0.64s`, `₹18.31/1000`); `15/15` good
- **Next:** Await owner approval to begin Phase 3 (Order support tool).

## 2026-12-14 — Phase 3 Part C (PostgreSQL 17) + Production Assistant Backend complete

- **Task ID:** P3-001
- **Phase:** 3 (`done`)
- **Objective:** Build Part C Order Support (`1,000` orders, `120` tickets) on local PostgreSQL 17 (per owner override from SQLite) plus Key Shelf model failover, Store SQL vs KB RAG vs Chat History RAG router, and Redis-ready `CacheBackend`.
- **Status:** `done`
- **Changed files:** `scripts/generate_data.py`, `scripts/seed_postgres.py`, `scripts/start_postgres.ps1`, `data/orders.csv`, `data/tickets.csv`, `backend/db.py`, `backend/order_service.py`, `backend/cache.py`, `backend/key_shelf.py`, `backend/memory.py`, `backend/router.py`, `backend/app.py`, `backend/templates/support.html`, `tests/test_phase3_orders.py`, `tests/test_phase3_assistant.py`, `tests/test_phase3_postgres_live.py`, `requirements.txt`, `.env.example`, `AI_NOTES.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/decisions/ADR-004-sqlite-part-c.md`, `README.md`, `PLANS.md`, `docs/phases/phase-03-context.md`, `ai-logs/implementation/2026-12-14-phase-03-orders-and-backend.md`
- **Commands:**
  - `.\.venv\Scripts\python.exe scripts/generate_data.py` → 1,000 orders + 120 tickets
  - Installed portable PostgreSQL 17.12-4 binaries under `C:\Users\anshv\pgsql` (since `winget` hit 403 on EDB installer), initialized cluster, started on `localhost:5432`
  - `.\.venv\Scripts\python.exe scripts/seed_postgres.py` → `{'products': 4, 'orders': 1000, 'tickets': 120}`
  - `.\.venv\Scripts\python.exe -m pytest -v` → `20 passed in 3.18s` (including live PostgreSQL integration test)
- **Next:** Await owner approval for Phase 4 (assignment polish / Loom checklist / optional Docker deployment packaging).

## 2026-12-14 — Customer UI (`UI/`) Daily Brew rebrand, pricing alignment & Customer Login page

- **Task ID:** UI-001
- **Objective:** Inspect `UI/`, align brand names & product pricing with Daily Brew, and build a styled Customer Login page + navbar Login button (Docker still deferred).
- **Changed files:** `UI/index.html`, `UI/package.json`, `UI/src/App.jsx`, `UI/src/data/covaCoffeeData.js`, `UI/src/data/coffeeData.js`, `UI/src/components/BrandIntroCurtain.jsx`, `UI/src/components/FloatingPillNavbar.jsx`, `UI/src/components/CovaHeroSection.jsx`, `UI/src/components/FavoritesAndBannerSection.jsx`, `UI/src/components/BeansShowcaseSection.jsx`, `UI/src/components/StickyMenuSection.jsx`, `UI/src/components/ExperienceAndSpotlightSection.jsx`, `UI/src/components/ReviewsLocationsFooterSection.jsx`, `UI/src/components/OrderBagDrawer.jsx`, `UI/src/components/ProductInspectorModal.jsx`, `UI/src/components/CustomerLoginPage.jsx`
- **Commands:** `Push-Location UI; npm run build; Pop-Location` → `✓ 1954 modules transformed`, `✓ built in 20.69s`
- **Next:** Connect `UI/` Customer Login/Bag/Assistant to FastAPI backend (`/api/chat`, `/api/products`, `/api/search`) if desired in Phase 4.

## 2026-12-14 — [SUPERSEDED] Twilio Phone Authentication (Backend + Postgres + React UI + Mock Tests)

- **Task ID:** AUTH-001
- **Objective:** Implement real Twilio Lookup v2 + Verify v2 phone OTP authentication (`backend/twilio_config.py`, `backend/twilio_service.py`, `backend/auth_routes.py`, Postgres `customers`/`auth_sessions`, `UI/` login + dashboard) with mock automated tests and a controlled live test script.
- **Status:** Superseded on 2026-12-14 by `AUTH-002` (SMTP Email OTP). External Twilio account untouched.
- **Commands:**
  - `.\.venv\Scripts\python.exe scripts/seed_postgres.py` → applied `customers` & `auth_sessions` schema
  - `.\.venv\Scripts\python.exe -m pytest -v` → 25 passed (after fixing `window_seconds` & cross-country lookup filter)
  - `Push-Location UI; npm run build; Pop-Location` → Vite production build succeeded (`1955 modules`)

## 2026-12-14 — SMTP Email OTP Authentication Migration

- **Task ID:** AUTH-002
- **Objective:** Replace Twilio SMS OTP completely with SMTP Email OTP authentication (`backend/email_config.py`, `backend/email_service.py`, `backend/auth_routes.py`, Postgres `email_otp_challenges`, updated `UI/` login/dashboard/navbar) while keeping existing Twilio account untouched and avoiding real emails in `pytest`.
- **Changed / Removed:** Uninstalled `twilio` from `.venv`; removed Twilio auth modules/tests/docs; updated `.env.example`, `.env` (gitignored), `backend/`, `UI/`, `scripts/test_smtp_live.py`, `tests/test_phase4_email_auth.py`, `docs/`, `AGENTS.md`, `README.md`, `AI_NOTES.md`, and `ai-logs/`.
- **Commands & Results:**
  - `.\.venv\Scripts\python.exe scripts/seed_postgres.py` → `Seeded PostgreSQL successfully: {'products': 4, 'orders': 1000, 'tickets': 120}`
  - `.\.venv\Scripts\python.exe -m pytest -v` → `27 passed in 4.55s` (including mock SMTP OTP tests, styled HTML email template, field-level validation, and live PostgreSQL auth roundtrip)
  - `Push-Location UI; npm run build; Pop-Location` → `✓ 1956 modules transformed`, `✓ built in 15.30s`
  - Read-only SMTP TLS check (`verify_smtp_connection()`) → `{'connected': True, 'host': 'smtp.gmail.com', 'port': 587}` (zero emails sent)
- **Status:** Complete & verified locally; controlled 1-email live smoke test (`scripts/test_smtp_live.py`) ready upon explicit recipient + `YES` confirmation.

## 2026-12-14 — Customer Order Studio, Lifecycle Actions, Notifications, Newsletter Guard, Bean Cutout Loader & Owner Review Sync

- **Task ID:** UI-002
- **Objective:** Implement owner-requested storefront upgrades (split auth, address book, payment checkout, 10m/2m windows, `packed`/`shipped`/`delivered`/`returned` transitions, Master-Detail Order Studio with item photos, persistent timestamped notification hub, email-matched newsletter with inline CID catalog email, Brew Buddy chat ordering with item visuals, circular favicon, and lag-free 2D canvas bean-cutout curtain), update documentation (`README.md`, `AI_NOTES.md`, `docs/API.md`, `docs/DATABASE.md`, `ai-logs/`), and push to `origin/phase-1-baseline`.
- **Changed files:** `UI/index.html`, `UI/public/favicon.png`, `UI/public/favicon.ico`, `UI/src/App.jsx`, `UI/src/components/BrandIntroCurtain.jsx`, `UI/src/components/BrewBuddyPage.jsx`, `UI/src/components/CustomerOrdersPage.jsx`, `UI/src/components/NotificationBanner.jsx`, `UI/src/components/NotificationBellMenu.jsx`, `UI/src/components/ReviewsLocationsFooterSection.jsx`, `UI/src/components/FloatingPillNavbar.jsx`, `UI/src/components/SubpageHeader.jsx`, `UI/src/utils/catalogResolver.js`, `UI/src/utils/notificationTemplates.js`, `backend/db.py`, `backend/email_service.py`, `backend/auth_routes.py`, `tests/test_phase4_email_auth.py`, `README.md`, `AI_NOTES.md`, `docs/API.md`, `docs/DATABASE.md`, `docs/BUILD_LOG.md`, `ai-logs/implementation/2026-12-14-customer-studio-and-reviews.md`
- **Commands & Results:**
  - `.\.venv\Scripts\python.exe scripts/seed_postgres.py` → `Seeded PostgreSQL successfully: {'products': 4, 'orders': 1000, 'tickets': 120}`
  - `Push-Location UI; npm run build; Pop-Location` → `✓ 1964 modules transformed`, `✓ built in 15.39s`
  - `.\.venv\Scripts\python.exe -m pytest -v` → `30 passed, 1 warning in 9.34s`
  - `git commit` (`2647954`) + `git -c http.sslBackend=openssl push origin phase-1-baseline` → pushed cleanly to GitHub (`origin/phase-1-baseline`).

## 2026-12-14 — Final Pre-Submission Visual & Resilience Polish (`OpenRouter`, Craft Builder, Story Cinema & Visual Menu)

- **Task ID:** UI-003
- **Objective:** Add OpenRouter backup failover slot in Key Shelf, luminous notification styling, interactive Custom Craft Coffee Studio, Catalog Search Modal, persistent bag + promos, community review composer, 4-Chapter Story Cinema & Experience Vignettes (`ExperienceAndSpotlightSection.jsx`), Visual Spotlight Menu Cards (`StickyMenuSection.jsx`), and run full pre-submission checks.
- **Changed files:** `.env.example`, `backend/key_shelf.py`, `tests/test_phase3_assistant.py`, `UI/src/App.jsx`, `UI/src/components/CatalogSearchModal.jsx`, `UI/src/components/CraftAndOriginsSection.jsx`, `UI/src/components/CustomerOrdersPage.jsx`, `UI/src/components/ExperienceAndSpotlightSection.jsx`, `UI/src/components/FloatingPillNavbar.jsx`, `UI/src/components/NotificationBanner.jsx`, `UI/src/components/NotificationBellMenu.jsx`, `UI/src/components/OrderBagDrawer.jsx`, `UI/src/components/ReviewsLocationsFooterSection.jsx`, `UI/src/components/StickyMenuSection.jsx`, `UI/src/utils/catalogResolver.js`, `UI/src/utils/notificationTemplates.js`, `README.md`, `AI_NOTES.md`, `docs/BUILD_LOG.md`.
- **Commands & Results:**
  - `Push-Location UI; npm run build; Pop-Location` → `✓ 1965 modules transformed`, `✓ built in 10.73s`
  - `.\.venv\Scripts\python.exe -m pytest -v` → `31 passed, 1 warning in 33.78s`
  - Live FastAPI health & catalog check (`http://127.0.0.1:8000/api/health`, `/api/products`, `/`) → `status: ok`, 3 healthy Key Shelf slots (`gemini-fast`, `gemini-strong`, `openrouter-backup`), `email_auth.ready: true`, `products_count: 4`.
- **Status:** Ready for owner review and commit/push.

## 2026-12-15 — Key Shelf Prompt-Based Key Alternation & 4-Layer Fallback System

- **Task ID:** KEYSHELF-002
- **Objective:** Extend `KeyShelf` and `AssistantRouter` with multi-key pool rotation (`GEMINI_API_KEYS`, `GEMINI_API_KEY_ALT`, `OPENROUTER_API_KEYS`, etc.), prompt-based tier/provider alternation (`select_routing_strategy`), 4-stage failover + deterministic SQL/KB local fallback, unit tests, and AI notes documentation.
- **Changed files:** `.env.example`, `backend/key_shelf.py`, `backend/router.py`, `tests/test_phase3_assistant.py`, `AI_NOTES.md`, `docs/BUILD_LOG.md`.
