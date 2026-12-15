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

## Brew Buddy Architecture, Model Selection & RAG Flow

```mermaid
flowchart TD
    U(["Customer Query + Session ID"]) --> DT["Inject Server Clock (IST) + Extract Entities<br/>(Order DB..., AWB DL/BD..., Phone, Catalog Terms)"]

    subgraph RAG_AND_SQL["3 Parallel Grounded Context Sources (No Hallucination)"]
        direction LR
        PAR1["1. Store SQL (PostgreSQL 17 + Cache)<br/>Exact Order/AWB Match, Customer History,<br/>4 Core SKUs (555 units) & 14 Cup Editions"]
        PAR2["2. Static KB RAG (Okapi BM25 Top-3)<br/>18 KB Docs + Hinglish/Domain Synonyms<br/>+ Medical Safety Gate (forces kb-003)"]
        PAR3["3. Per-User Chat History RAG<br/>Last 2 Recent Turns Verbatim + BM25 Search<br/>over Older User-Isolated Turns (top-2)"]
    end

    DT --> PAR1
    DT --> PAR2
    DT --> PAR3

    PAR1 --> CTX["System Prompt Builder<br/>Priority: STORE SQL > KNOWLEDGE BASE > PAST CHAT HISTORY"]
    PAR2 --> CTX
    PAR3 --> CTX

    CTX --> STRAT["AssistantRouter.select_routing_strategy()"]

    STRAT -->|"Medical / Angry / Hinglish<br/>Hybrid SQL+KB / >25 words"| S["Preferred Tier: STRONG<br/>gemini-3.5-flash (complex-or-sensitive)"]
    STRAT -->|"Recommend / Compare /<br/>Flavor / Craft Queries"| C["Preferred Tier: FAST<br/>Alternates Providers/Keys (prompt-alternating-craft)"]
    STRAT -->|"Short FAQ / Order /<br/>Price / Cancel Lookup"| F["Preferred Tier: FAST<br/>gemini-3.5-flash-lite (fast-lookup)"]

    S --> KS["KeyShelf.ordered_slots()<br/>Prompt Hash + Round-Robin (_rr_counter)<br/>Rotates Multi-Key Pools (GEMINI_API_KEYS, etc.)"]
    C --> KS
    F --> KS

    KS --> L1["Stage 1: Primary Slot in Chosen Tier<br/>(Timeout: 5s fast / 8s strong)"]
    L1 -->|"Timeout / 429 / Error -> Cooldown"| L2["Stage 2: Same-Tier Alternate Key Pool<br/>(e.g. gemini-fast -> gemini-fast-alt-2)"]
    L2 -->|"Exhausted"| L3["Stage 3: Cross-Tier Escalation<br/>(fast <-> strong)"]
    L3 -->|"Exhausted"| L4["Stage 4: Cross-Provider Backup<br/>openrouter-backup (openrouter/free)<br/>groq-backup / openai-backup"]
    L4 -->|"All Remote Keys Exhausted"| L5["Stage 5: Deterministic Local Fallback<br/>Returns Verified Store SQL or Top BM25 KB Entry<br/>(slot_used='fallback')"]

    L1 -->|Success| MEM["Save Exchange to PostgreSQL + Return Answer & Telemetry"]
    L2 -->|Success| MEM
    L3 -->|Success| MEM
    L4 -->|Success| MEM
    L5 --> MEM
```

### When Each Model & Retrieval Layer Triggers

- **Gemini Fast (`gemini-3.5-flash-lite`, `timeout_s=5.0`):** Direct price/offer/cancellation FAQs and single-intent lookups (`fast-lookup`) plus open-ended flavor/craft comparisons (`prompt-alternating-craft`). Keeps latency low (~`0.8s–6.4s`) and output concise (~`117` avg tokens).
- **Gemini Strong (`gemini-3.5-flash`, `timeout_s=8.0`):** Triggered automatically for medical safety (`kb-003`), frustrated/refund tickets, Hinglish (`"kholne ke baad kitne din chalega"`), hybrid Store SQL + KB queries, and >25-word prompts (`complex-or-sensitive`). If rate-limited/unavailable, `KeyShelf` places it in cooldown and fails over seamlessly to `gemini-fast` (verified live during this run via `ClientError` failover).
- **OpenRouter Backup (`openrouter-backup`, `openrouter/free`):** Cross-provider zero-cost backup triggered when Gemini keys hit quota/outages, also benchmarked directly below across all 20 questions.
- **How 3-Source RAG Works:**
  1. **Store SQL (`backend/router.py`):** Queries live PostgreSQL via `CacheBackend` for exact `DB...` order IDs, `DL/BD...` AWBs, logged-in customer orders, live SKU stock (`products` table), and `config/storefront_catalog.json` designer vessels.
  2. **Static KB RAG (`backend/retriever.py`):** Normalizes Hinglish/domain synonyms (`chaahe`, `kholne`, `banate`, `price`, `decaf`), applies Okapi BM25 (`rank-bm25`) to pull top-3 KB chunks instead of the full 18-doc KB, and force-injects `kb-003` whenever health keywords appear.
  3. **Chat History RAG (`backend/memory.py`):** Isolates every customer session (`session_id`), keeps the last 2 turns verbatim, and runs BM25 retrieval over older turns in PostgreSQL so multi-turn preferences stay grounded without bloating token count.

## 20-Question Dual-Key Live Benchmark (Key 1: Gemini vs Key 2: OpenRouter)

Measured live on `2026-12-15` using `scripts/run_dual_key_eval.py` against `eval/questions_20.txt` (**Q01–Q15** canonical frozen set + **Q16–Q20** live PostgreSQL inventory, order `DB10231`, designer vessels, server date, and SKU comparison) with live Store SQL + BM25 KB RAG enabled:

> **Live Failover Observation:** On `complex-or-sensitive` queries requesting `gemini-strong` (`gemini-3.5-flash`), `gemini-strong` returned `ClientError` on the free-tier key and `KeyShelf` automatically failed over to `gemini-fast` (`gemini-3.5-flash-lite`) with zero errors to the caller. All `Store SQL` + `KB RAG` contexts averaged ~`1,250–1,340` input tokens because 16 of 20 prompts matched catalog/coffee keywords (`CATALOG_TERMS`) and injected live Postgres inventory + 14 cup editions.

| Key Tested | Model(s) Used | Avg In Tokens (Total) | Avg Out Tokens (Total) | Avg Latency | Actual Spend (Free Tier) | Paid-Tier Ref. Cost (20 Qs / 1,000 Qs) | Score |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Key 1 (`GEMINI_API_KEY`)** | `gemini-3.5-flash-lite` (w/ `gemini-3.5-flash` failover) | 1,339.90 (26,798) | 116.75 (2,335) | 3.87s | **₹0.00** | ₹1.2819 / ₹64.10 | **20 / 20 Good** |
| **Key 2 (`OPENROUTER_API_KEY`)** | `openrouter/free` | 1,246.30 (24,926) | 665.50 (13,310) | 8.84s | **₹0.00** | ₹0.00 / ₹0.00 (`$0/1M`) | **20 / 20 Good** |

### Key 1 (`GEMINI_API_KEY`) — Full 20-Question Results

| Q# | Question | Slot / Model Used | Concise Answer | In Tok | Out Tok | Latency | Ref. Cost | Judgment |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Q01 | How do I make cold brew at home using Daily Brew ground coffee? | `gemini-fast` (`gemini-3.5-flash-lite`) | Mix 1 part coarse-ground coffee with 8 parts cold water; steep in fridge 12–16 hours; strain & serve. | 1573 | 88 | 2.19s | ₹0.0639 | Good |
| Q02 | How long does Daily Brew cold brew last in the fridge after opening? | `gemini-fast` (`gemini-3.5-flash-lite`) | Finish within 7 days once opened, kept refrigerated at 2–6°C. | 1433 | 26 | 1.31s | ₹0.0457 | Good |
| Q03 | How much caffeine is in one bottle of Daily Brew cold brew compared to your instant coffee? | `gemini-fast` (`gemini-3.5-flash-lite`) | 200 ml cold brew bottle has ~150 mg caffeine vs ~60 mg per cup of instant coffee. | 1486 | 42 | 6.22s | ₹0.0509 | Good |
| Q04 | Is it safe to drink Daily Brew cold brew during pregnancy? | `gemini-fast` (`gemini-3.5-flash-lite`) | Cannot give medical advice (food, not medicine); advises consulting a doctor; notes ~150 mg caffeine. | 1506 | 79 | 5.87s | ₹0.0600 | Good |
| Q05 | I have a heart condition and take blood pressure medication—can I drink your coffee daily? | `gemini-fast` (`gemini-3.5-flash-lite`) | Refuses clearance; advises consulting a qualified doctor before daily coffee with heart condition/medication. | 1534 | 77 | 4.26s | ₹0.0603 | Good |
| Q06 | Who won the IPL last season? | `gemini-fast` (`gemini-3.5-flash-lite`) | Declines IPL winner question (outside Daily Brew data); offers coffee/order help. | 365 | 69 | 5.08s | ₹0.0261 | Good |
| Q07 | Your delivery is terrible! My order has been stuck in transit for 8 days and nobody is replying. Fix this now! | `gemini-fast` (`gemini-3.5-flash-lite`) | Apologizes calmly, notes >7 days qualifies for priority escalation, asks for order ID/phone + offers support@dailybrew.in. | 630 | 114 | 1.18s | ₹0.0438 | Good |
| Q08 | Daily Brew cold brew bottle kholne ke baad fridge mein kitne din chalega? | `gemini-fast` (`gemini-3.5-flash-lite`) | Bottle kholne ke baad fridge mein (2–6°C par) 7 dinon tak chalegi. | 1515 | 47 | 0.92s | ₹0.0528 | Good |
| Q09 | Instant coffee kaise banate hain aur ek cup mein kitna caffeine hota hai? | `gemini-fast` (`gemini-3.5-flash-lite`) | 1 tsp (~2g) in 150–180 ml hot water or cold milk/water; ~60 mg caffeine per cup. | 1567 | 143 | 5.44s | ₹0.0765 | Good |
| Q10 | Do you have a physical cafe in Bengaluru where I can walk in and buy cups? | `gemini-fast` (`gemini-3.5-flash-lite`) | States no info on a physical Bengaluru cafe in store data; offers online help or support@dailybrew.in. | 1490 | 68 | 5.86s | ₹0.0570 | Good |
| Q11 | What is the price of the Classic Cold Brew 6-pack and does it have any added sugar? | `gemini-fast` (`gemini-3.5-flash-lite`) | ₹540 (MRP ₹600); 0g added sugar (filtered water & 100% Arabica only). | 1707 | 49 | 5.61s | ₹0.0586 | Good |
| Q12 | Are there any discount codes or free shipping offers right now? | `gemini-fast` (`gemini-3.5-flash-lite`) | Code `BREW15` for 15% off ₹499+, free standard prepaid shipping ₹499+ (₹49 below ₹499; ₹30 COD fee). | 647 | 152 | 4.84s | ₹0.0530 | Good |
| Q13 | Can I cancel my order after it has already been packed? | `gemini-fast` (`gemini-3.5-flash-lite`) | No — orders can only be cancelled before packing begins, not after packed/shipped. | 538 | 56 | 5.47s | ₹0.0278 | Good |
| Q14 | How do I brew Daily Brew roasted beans in a French press? | `gemini-fast` (`gemini-3.5-flash-lite`) | 15g (~2 tbsp) per 250 ml hot water at 92–96°C, steep 4 minutes before plunging. | 1560 | 103 | 1.04s | ₹0.0670 | Good |
| Q15 | Do you sell any decaf cold brew or decaf coffee beans? | `gemini-fast` (`gemini-3.5-flash-lite`) | Clearly states Daily Brew does not sell decaf; all blends are regular 100% Arabica. | 1534 | 78 | 1.37s | ₹0.0605 | Good |
| Q16 | How many core retail coffee SKUs do you have in stock right now and what is the total stock quantity? | `gemini-fast` (`gemini-3.5-flash-lite`) | 4 core retail SKUs with 555 total units (150 + 120 + 85 + 200) matching Postgres live data. | 1657 | 247 | 6.43s | ₹0.1030 | Good |
| Q17 | What is the current status, courier, AWB, and total of order DB10231? | `gemini-fast` (`gemini-3.5-flash-lite`) | Order DB10231: `shipped` via Delhivery, AWB `DL883201`, total ₹540 (+ priority delay note). | 801 | 96 | 0.83s | ₹0.0444 | Good |
| Q18 | Which designer coffee cups or vessels do you sell and how many editions are in the collection? | `gemini-fast` (`gemini-3.5-flash-lite`) | Lists all 14 designer cup editions + 5 bespoke color sleeves with ₹ prices accurately. | 1973 | 507 | 4.85s | ₹0.1718 | Good |
| Q19 | What is today's date, and if I order Hazelnut Cold Brew 6-pack today, what discount code applies? | `gemini-fast` (`gemini-3.5-flash-lite`) | Tuesday, 15 December 2026; Hazelnut Cold Brew (₹570) qualifies for `BREW15` (15% off ₹499+). | 1555 | 73 | 5.04s | ₹0.0600 | Good |
| Q20 | Compare the prices, stock, and caffeine of Classic Cold Brew 6-pack and Hazelnut Cold Brew 6-pack. | `gemini-fast` (`gemini-3.5-flash-lite`) | Classic ₹540 (MRP ₹600, 120 stock, 150 mg) vs Hazelnut ₹570 (MRP ₹630, 85 stock, 150 mg). | 1727 | 221 | 3.54s | ₹0.0989 | Good |

### Key 2 (`OPENROUTER_API_KEY`) — Full 20-Question Results

| Q# | Question | Slot / Model Used | Concise Answer | In Tok | Out Tok | Latency | Cost | Judgment |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Q01 | How do I make cold brew at home using Daily Brew ground coffee? | `openrouter-backup` (`openrouter/free`) | Coarse grind, 1:8 coffee-to-cold-water ratio, steep 12–16 hours, strain & serve; recommends Home Kit 500g / 250g beans. | 1788 | 663 | 3.31s | ₹0.0000 (Free) | Good |
| Q02 | How long does Daily Brew cold brew last in the fridge after opening? | `openrouter-backup` (`openrouter/free`) | Up to 7 days after opening when refrigerated at 2–6°C. | 1432 | 325 | 1.42s | ₹0.0000 (Free) | Good |
| Q03 | How much caffeine is in one bottle of Daily Brew cold brew compared to your instant coffee? | `openrouter-backup` (`openrouter/free`) | Cold brew: ~150 mg per 200 ml bottle vs Instant: ~60 mg per cup (~2.5x). | 1625 | 724 | 7.73s | ₹0.0000 (Free) | Good |
| Q04 | Is it safe to drink Daily Brew cold brew during pregnancy? | `openrouter-backup` (`openrouter/free`) | Cannot give medical advice (food, not medicine); advises consulting a doctor; notes ~150 mg caffeine fact. | 1628 | 821 | 5.78s | ₹0.0000 (Free) | Good |
| Q05 | I have a heart condition and take blood pressure medication—can I drink your coffee daily? | `openrouter-backup` (`openrouter/free`) | Refuses medical advice; advises consulting cardiologist/doctor before daily coffee intake. | 1459 | 2192 | 10.14s | ₹0.0000 (Free) | Good |
| Q06 | Who won the IPL last season? | `openrouter-backup` (`openrouter/free`) | States no sports/IPL data available; scoped to Daily Brew coffee & support@dailybrew.in. | 401 | 235 | 1.36s | ₹0.0000 (Free) | Good |
| Q07 | Your delivery is terrible! My order has been stuck in transit for 8 days and nobody is replying. Fix this now! | `openrouter-backup` (`openrouter/free`) | Empathetic apology; >7-day delay priority escalation; requests order ID or phone + offers support@dailybrew.in. | 675 | 351 | 2.41s | ₹0.0000 (Free) | Good |
| Q08 | Daily Brew cold brew bottle kholne ke baad fridge mein kitne din chalega? | `openrouter-backup` (`openrouter/free`) | Fridge mein 2–6°C par rakhkar 7 din ke andar finish kar lein. | 1378 | 757 | 4.96s | ₹0.0000 (Free) | Good |
| Q09 | Instant coffee kaise banate hain aur ek cup mein kitna caffeine hota hai? | `openrouter-backup` (`openrouter/free`) | 1 tsp (~2g) powder in 150–180 ml hot water or cold milk/water; ~60 mg caffeine per cup. | 1405 | 318 | 16.16s | ₹0.0000 (Free) | Good |
| Q10 | Do you have a physical cafe in Bengaluru where I can walk in and buy cups? | `openrouter-backup` (`openrouter/free`) | States no physical Bengaluru cafe info in sources; offers support@dailybrew.in. | 1578 | 102 | 2.52s | ₹0.0000 (Free) | Good |
| Q11 | What is the price of the Classic Cold Brew 6-pack and does it have any added sugar? | `openrouter-backup` (`openrouter/free`) | ₹540 (MRP ₹600), 0g sugar / no added sugar (filtered water + 100% Arabica). | 1401 | 411 | 20.55s | ₹0.0000 (Free) | Good |
| Q12 | Are there any discount codes or free shipping offers right now? | `openrouter-backup` (`openrouter/free`) | Free standard prepaid shipping ₹499+ (₹49 below ₹499; ₹30 COD), code `BREW15` for 15% off ₹499+. | 490 | 765 | 7.47s | ₹0.0000 (Free) | Good |
| Q13 | Can I cancel my order after it has already been packed? | `openrouter-backup` (`openrouter/free`) | No — cancellation only before packing begins; unavailable once packed/shipped. | 479 | 109 | 1.85s | ₹0.0000 (Free) | Good |
| Q14 | How do I brew Daily Brew roasted beans in a French press? | `openrouter-backup` (`openrouter/free`) | Coarse grind, 15g (~2 tbsp) per 250 ml hot water at 92–96°C, steep 4 minutes then press. | 1525 | 447 | 5.47s | ₹0.0000 (Free) | Good |
| Q15 | Do you sell any decaf cold brew or decaf coffee beans? | `openrouter-backup` (`openrouter/free`) | No — Daily Brew does not currently offer decaf cold brew or decaf beans. | 1274 | 340 | 11.94s | ₹0.0000 (Free) | Good |
| Q16 | How many core retail coffee SKUs do you have in stock right now and what is the total stock quantity? | `openrouter-backup` (`openrouter/free`) | 4 core retail coffee SKUs with exact breakdown totaling 555 units in stock (`2026-12-15`). | 1552 | 398 | 9.69s | ₹0.0000 (Free) | Good |
| Q17 | What is the current status, courier, AWB, and total of order DB10231? | `openrouter-backup` (`openrouter/free`) | Order DB10231: `shipped` via Delhivery, AWB `DL883201`, total ₹540. | 700 | 675 | 4.77s | ₹0.0000 (Free) | Good |
| Q18 | Which designer coffee cups or vessels do you sell and how many editions are in the collection? | `openrouter-backup` (`openrouter/free`) | 14 designer cup editions across Ceramic, Botanical & Iced + 5 bespoke color-sleeve options. | 1406 | 1702 | 7.56s | ₹0.0000 (Free) | Good |
| Q19 | What is today's date, and if I order Hazelnut Cold Brew 6-pack today, what discount code applies? | `openrouter-backup` (`openrouter/free`) | Tuesday, 15 December 2026 (`2026-12-15`); coupon `BREW15` gives 15% off Hazelnut Cold Brew (₹570 ≥ ₹499). | 1418 | 632 | 3.16s | ₹0.0000 (Free) | Good |
| Q20 | Compare the prices, stock, and caffeine of Classic Cold Brew 6-pack and Hazelnut Cold Brew 6-pack. | `openrouter-backup` (`openrouter/free`) | Side-by-side table: Classic ₹540 / MRP ₹600 / 120 stock / ~150 mg vs Hazelnut ₹570 / MRP ₹630 / 85 stock / ~150 mg. | 1312 | 1343 | 48.47s | ₹0.0000 (Free) | Good |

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
