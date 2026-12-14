# Daily Brew AI

Take-home implementation for a fictional D2C coffee brand. **Part B (Brew Buddy)** is mandatory. **Part C (order support tool)** is the chosen companion piece. Part A is deferred.

Assignment source: [docs/assignment/Tech-Intern-Take-home-Assignment.pdf](docs/assignment/Tech-Intern-Take-home-Assignment.pdf)

## Current status

**Assignment Phases 1–3 + Extended Customer Storefront & Order Studio complete (local `.venv` + local PostgreSQL 17, without Docker):** Built Part B Brew Buddy (`baseline.py`, `optimized.py`, live router with Gemini + OpenRouter Key Shelf failover & Store SQL vs KB RAG vs History RAG), Part C Order Support (`1,000` orders + `120` tickets in PostgreSQL, FastAPI + HTML console), AND the customer storefront (`UI/`) with SMTP Email OTP auth, multi-address book, Master-Detail Order Studio, interactive 5-step Custom Craft Coffee Studio, 4-Chapter Story Cinema & Spotlight Menu Cards, Catalog Search Modal, persistent bag + promos (`BREW15`/`DAILY10`), customer review writer, luminous timestamped notification center, and interactive Brew Buddy chat ordering (**31 pytest tests passing**).

| Phase | What | Status |
| --- | --- | --- |
| 0 | Research, architecture, agent docs, git | Done (`fbb1173` on `main`) |
| 1 | Brew Buddy baseline + eval | Done (15-question baseline measured on `gemini-3.5-flash-lite`) |
| 2 | BM25 optimization + comparison | Done (-79.4% input tokens, -60.5% est. cost, 15/15 good) |
| 3 | Order support tool (PostgreSQL) + Assistant backend (Key Shelf, History RAG, Redis-ready cache) | Done (20 core pytest tests passing including live Postgres) |
| 4 | Customer Storefront (`UI/`), SMTP Email OTP auth, Custom Craft Coffee Studio, Story Cinema & Visual Menu, Search, Promos & Master-Detail Order Studio | Done (`31 passed` pytest + Vite build `1,965` modules; Docker deferred per owner review) |
| 5+ | Docker deployment packaging & optional portal expansions | Deferred per owner review |

## Owner Review & Architectural Decisions

All major UX and engineering pivots requested during owner reviews are tracked in [AI_NOTES.md](AI_NOTES.md) and [docs/BUILD_LOG.md](docs/BUILD_LOG.md), including:

- **PostgreSQL over SQLite** & **no-Docker rapid iteration** during active build/review (`ADR-004`, `scripts/start_postgres.ps1`).
- **SMTP Email OTP Auth** (`smtplib` + salted HMAC-SHA256 OTP hashes, `HttpOnly` + CSRF cookies) replacing Twilio SMS OTP (`docs/features/EMAIL_AUTH.md`).
- **Split Log In / Sign Up, Multi-Address Book & Checkout Payment Methods** (`CustomerLoginPage.jsx`, `CustomerProfilePage.jsx`, `OrderBagDrawer.jsx`).
- **Master-Detail Order Studio & Full Lifecycle (`packed` → `shipped` → `delivered` → `returned`)** with live 10-minute prep & 2-minute edit/cancel countdowns, ordered item pedestals/images (`catalogResolver.js`), and inline return reason tracking (`CustomerOrdersPage.jsx`).
- **Persistent Timestamped Notifications** (`user_notifications` table, glowing Bell Hub `NotificationBellMenu.jsx`, floating toasts `NotificationBanner.jsx`, and clickable Order Activity Dock).
- **Newsletter Email-Match Guard & HTML Showcase Mail** rejecting mismatched emails (`403`, zero mails sent), keeping the subscribed address visible with **Unsubscribe**, and sending inline CID product showcase cards (`backend/email_service.py`, `ReviewsLocationsFooterSection.jsx`).
- **Full-Window Brew Buddy Chat & Direct Item Ordering** showing product images/details and instant PostgreSQL checkout inside chat (`BrewBuddyPage.jsx`), **2D `<canvas>` coffee-bean cutout loading screen** (`BrandIntroCurtain.jsx`), and circular **Morning Brew** browser favicon (`UI/public/favicon.png`).
- **Final Pre-Submission Polish & Failover:** Added **OpenRouter (`openrouter/free`) backup slot** in `backend/key_shelf.py`, built the **interactive 5-step Custom Craft Coffee Studio** (`CraftAndOriginsSection.jsx`), **global Catalog Search modal** (`CatalogSearchModal.jsx`), **persistent Bag + `BREW15`/`DAILY10` promos** (`OrderBagDrawer.jsx`), **community Review writer** (`ReviewsLocationsFooterSection.jsx`), **4-chapter Visual Story Cinema & Experience Vignettes** (`ExperienceAndSpotlightSection.jsx`), and **Visual Spotlight Menu Cards** (`StickyMenuSection.jsx`).

## How to run (under 5 minutes) — local `.venv` + PostgreSQL 17 (no Docker during dev)

1. Ensure Python 3.14 and activate `.venv`:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. Copy `.env.example` to `.env`, set `GEMINI_API_KEY`, and confirm `DATABASE_URL` (`postgresql://postgres:postgres@localhost:5432/daily_brew`).
3. Start local PostgreSQL 17 (installed under `C:\Users\anshv\pgsql`, no Docker):
   ```powershell
   .\scripts\start_postgres.ps1
   ```
4. Generate/seed CSVs and load PostgreSQL:
   ```powershell
   python scripts/generate_data.py
   python scripts/seed_postgres.py
   ```
5. Run tests (includes live PostgreSQL integration tests when Postgres is running):
   ```powershell
   pytest -v
   ```
6. Start the FastAPI Order Support & Brew Buddy console:
   ```powershell
   uvicorn backend.app:app --reload --port 8000
   ```
   Open `http://127.0.0.1:8000` in your browser.
7. Optional CLI Part B eval & comparison:
   ```powershell
   python baseline.py
   python optimized.py
   python scripts/compare_eval.py
   ```
8. **Customer Storefront (`UI/`) & Email OTP Auth (`EMAIL_AUTH_ENABLED=true`):**
   - Configure SMTP settings (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `OTP_PEPPER`, `EMAIL_AUTH_ENABLED=true`) in `.env` (see [docs/features/EMAIL_AUTH.md](docs/features/EMAIL_AUTH.md) and [docs/security/EMAIL_AUTH_SECURITY.md](docs/security/EMAIL_AUTH_SECURITY.md)).
   - Run the Vite frontend alongside FastAPI (`uvicorn backend.app:app --reload --port 8000`):
     ```powershell
     cd UI
     npm run dev
     ```
   - Controlled live SMTP check (never runs automatically; verifies TLS login first and asks `YES` confirmation before sending 1 test OTP email):
     ```powershell
     python scripts/test_smtp_live.py
     ```

See [AGENTS.md](AGENTS.md), [GOALS.md](GOALS.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/DATABASE.md](docs/DATABASE.md).

## Scaling Part C Search to 1 Lakh (100,000) Orders

Yes—search stays fast at 100,000+ orders because **PostgreSQL** avoids full CSV/table scans and resolves every lookup via B-tree indexes (`O(log N)`):

- `order_id` is the `PRIMARY KEY` (B-tree index), so `DB10231` resolves in ~3–4 index hops.
- `customer_phone` uses a composite B-tree index `(customer_phone, created_at DESC)`, returning all of that customer's orders already ordered newest-first without sorting 100,000 rows.
- `awb` uses a partial B-tree index (`WHERE awb <> ''`), keeping unshipped `packed` rows out of the index.
- Hot product catalog and repeat order/session lookups sit behind `CacheBackend` (`backend/cache.py`: Redis when `REDIS_URL` is configured in production/Docker; in-memory TTL cache locally).

## Results (Part B)

Measured on the **frozen** 15-question set (`eval/questions.txt`) using `gemini-3.5-flash-lite` on 2026-12-14:

| Version | Avg input tokens | Avg output tokens | Est. cost per 1,000 questions (₹) | Avg latency (s) | Good answers (out of 15) |
| --- | --- | --- | --- | --- | --- |
| Baseline (`baseline.py`) | 1,338.40 | 40.13 | ₹46.36 (₹0.00 actual on Free tier) | 0.81 | 15 / 15 |
| Optimized (`optimized.py`, BM25 top-3) | 276.07 | 46.13 | ₹18.31 (₹0.00 actual on Free tier) | 0.64 | 15 / 15 |

**Why BM25 top-3 retrieval:** Sending all 18 KB entries every call wastes input tokens on unrelated topics (`1,338.40` input tokens/question). In-memory Okapi BM25 (`rank-bm25`) with lightweight query-side Hinglish/domain synonyms (`backend/retriever.py`) and a medical-keyword safety gate (`kb-003`) cuts average input tokens by **79.4%** (`1,338.40 → 276.07`), drops estimated paid-tier cost by **60.5%** (`₹46.36 → ₹18.31` per 1,000 questions), and lowers latency (`0.81s → 0.64s`) while keeping **15/15** quality—without modifying `kb-001`–`kb-005` or needing embeddings/vector DBs.

Cost formula applied to **actual** provider-reported token averages (`gemini-3.5-flash-lite` published paid-tier pricing as of 2026-12-14: `$0.30 / 1M` input tokens, `$2.50 / 1M` output tokens including thinking tokens; `USD_INR = 92.38`):

```text
cost_per_question_usd = (avg_input / 1e6) * 0.30
                      + (avg_output / 1e6) * 2.50
cost_per_1000_inr     = cost_per_question_usd * 1000 * 92.38
```

Actual spend on the Google AI Studio **Free tier** was ₹0.00; the paid-tier equivalent is reported alongside it for fair comparison. Scored against `eval/expected.md` on 2026-12-14 (note: on Q2, both versions answered "within 7 days" without repeating `2–6°C` since the question already asked about the fridge).

### Multi-country bonus (Dubai / AED without copy-pasting KB)

See [config/regions.json](config/regions.json). Product brewing, storage, caffeine, and health-safety KB entries stay shared in one canonical KB, while country-specific values (currency `INR` vs `AED`, prices, delivery SLAs, COD/shipping fees, promo codes, and supported languages `["en", "ar"]`) live in a small per-region config overlay keyed by region code (`IN` / `AE`). At request time, the selected region's parameters are injected into the prompt header and responses are localized without duplicating the KB.

## What we would do with another week

- Dubai/AED config without copy-pasting the KB (Part B bonus)
- LLM-as-judge as a second scoring pass, still keeping human labels
- Part A JSON-driven product page if the assignment still wants breadth
- Hardening: auth on the internal tool, more tests, deployment

## Agent workflow artifacts

- [AGENTS.md](AGENTS.md) — instructions for coding agents
- [AI_NOTES.md](AI_NOTES.md) — real AI mistakes and human overrides / owner reviews
- [docs/BUILD_LOG.md](docs/BUILD_LOG.md) — chronological build and verification log
- [ai-logs/](ai-logs/README.md) — session records
- [docs/research/](docs/research/RESEARCH_REPORT.md) — sources and conclusions
