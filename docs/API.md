# API.md

FastAPI service (`backend/app.py`) for Part C Order Support, Brew Buddy Production Assistant, and Customer Email OTP Authentication.

Base URL: `http://127.0.0.1:8000` (local).

## Part C — Order support

### `GET /`

Server-rendered order search and open-tickets console (`backend/templates/support.html`).

### `GET /api/search?q=<query>`

Interprets `q` as:
1. Exact `order_id` (`DB` + digits, e.g. `DB10231`)
2. Exact `awb` (e.g. `DL883201`)
3. `customer_phone` (10-digit phone, e.g. `9876500011`)

Returns all orders for that customer sorted newest-first (`created_at DESC`) with `late_shipment_flag` (`status == 'shipped'` and `>7 days`). Cached via `CacheBackend` (Redis in production/Docker; in-memory TTL locally).

### `GET /api/tickets/open`

Returns open tickets joined with each customer's latest order, `multi_open_ticket_flag` (`>1` open ticket), `late_shipment_flag`, and editable `suggested_reply` by status (`packed`, `shipped`, `delivered`, `returned`). Never auto-sends external messages.

### `GET /api/products`

Returns active store catalog (`products` table in PostgreSQL), served through `CacheBackend`.

## Part B+ — Production Brew Buddy Assistant

### `POST /api/chat`

Payload: `{ "session_id": "...", "question": "...", "customer_phone": "...", "customer_email": "..." }`

- Differentiates **Store SQL** (parameterized `orders`/`products` queries), **KB RAG** (BM25 top-3 + medical gate), and **Chat History RAG** (last 4 turns + BM25 top-2 over older turns strictly scoped to `session_id`).
- Auto-routes model tier (`fast` vs `strong`) via `KeyShelf` with per-attempt timeouts, circuit breakers, and cross-model failover.
- Per-session rate limit enforced via `CacheBackend`.

### `GET /api/chat/sessions`, `GET /api/chat/history`, `DELETE /api/chat/history`

Lists, reads, and clears real persisted `chat_messages` threads scoped by `session_id` / prefix.

### `GET /api/health`

Returns non-secret Key Shelf slot status, readiness, and non-secret `email_auth` readiness summary (`email_auth_enabled`, `smtp_host`, `smtp_port`, `ready`).

## Customer Authentication — SMTP Email OTP (`backend/auth_routes.py`)

### `POST /api/v1/auth/email/send-otp`

Payload: `{ "email": "you@example.com", "mode": "login" | "signup", "full_name": "Optional Name" }`

Normalizes email, enforces IP/email rate limits and 60s resend cooldown, validates login vs registration mode cleanly, hashes a cryptographic 6-digit OTP into PostgreSQL (`email_otp_challenges`, 5-minute expiry), and sends it via SMTP (`200 { status: "sent", email, expires_in_seconds: 300, cooldown_seconds: 60 }`).

### `POST /api/v1/auth/email/resend-otp`

Payload: `{ "email": "you@example.com", "full_name": "" }`

Issues a fresh 6-digit OTP when the 60s cooldown has elapsed (`429` otherwise).

### `POST /api/v1/auth/email/verify-otp`

Payload: `{ "email": "you@example.com", "code": "123456", "full_name": "", "phone": "", "address": "", "pincode": "" }`

Verifies OTP hash (max 5 attempts, 5-minute TTL, single-use), upserts the verified customer record, creates a hashed `auth_sessions` row, sets `db_session` (`HttpOnly`) + `db_csrf` cookies, and returns `{ authenticated: true, is_new_customer, customer, csrf_token }`.

### `GET /api/v1/auth/me` & `PUT /api/v1/auth/profile`

Requires valid `db_session` cookie (`401` if absent/revoked/expired). Returns/updates `{ authenticated: true, customer, csrf_token }`, including saved delivery `addresses` and newsletter `is_subscribed` status.

### `POST /api/v1/auth/addresses`, `POST /api/v1/auth/addresses/{id}/default`, `DELETE /api/v1/auth/addresses/{id}`

CSRF-protected CRUD for multiple saved customer delivery addresses & PIN codes (`customer_addresses`).

### `GET /api/v1/auth/my-orders` & Order Lifecycle Routes

Requires valid `db_session` cookie (`401` if absent). State-changing endpoints require matching `X-CSRF-Token`:

- `GET /api/v1/auth/my-orders` — returns newest-first orders matched by account email or linked phone plus `server_time`
- `POST /api/v1/auth/orders` — places a new `packed` order with `items`, `total`, `pincode`, `delivery_address`, `payment_method`, `customer_note`, and persists a timestamped notification
- `POST /api/v1/auth/orders/{order_id}/note` — edits `customer_note` while `packed` within the 2-minute window (`120s`)
- `POST /api/v1/auth/orders/{order_id}/cancel` — cancels a `packed` order within the 2-minute window (`120s`)
- `POST /api/v1/auth/orders/{order_id}/ship` — transitions `packed` → `shipped` with courier and generated `DLV...` AWB
- `POST /api/v1/auth/orders/{order_id}/deliver` — transitions `shipped` → `delivered`
- `POST /api/v1/auth/orders/{order_id}/return` — transitions `delivered` → `returned` with `reason` saved

### `GET /api/v1/auth/notifications`, `POST /api/v1/auth/notifications/{id}/read`, `POST /api/v1/auth/notifications/read-all`

Returns timestamped `user_notifications` with `unread_count` and supports per-item or bulk read acknowledgement.

### `POST /api/v1/auth/newsletter/subscribe` & `POST /api/v1/auth/newsletter/unsubscribe`

CSRF-protected subscription endpoints. `/subscribe` strictly verifies the submitted email matches the signed-in customer email (`403` and zero emails sent on mismatch) before persisting `newsletter_subscriptions` and sending the Daily Brew HTML catalog showcase email.

### `POST /api/v1/auth/logout`

Requires valid `db_session` cookie plus matching `X-CSRF-Token` header (`403` on CSRF mismatch). Revokes the session in PostgreSQL and deletes `db_session` and `db_csrf` cookies.
