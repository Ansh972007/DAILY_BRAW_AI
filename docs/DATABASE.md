# DATABASE.md

PostgreSQL (`psycopg` + `psycopg_pool`) primary store, replacing the Phase 0 SQLite plan per owner decision (2026-12-14; see [AI_NOTES.md](../AI_NOTES.md) and [ADR-004](decisions/ADR-004-sqlite-part-c.md)).

## Source & seed files

- `data/orders.csv` — 1,000 rows grown from the 4 PDF sample rows (`DB10231`–`DB11230`)
- `data/tickets.csv` — 120 rows grown from the 2 PDF sample tickets (`T501`–`T620`), including multi-open-ticket cases
- `config/regions.json` — product pricing / region overlay

## PostgreSQL schema

```sql
CREATE TABLE IF NOT EXISTS products (
  sku TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_inr INTEGER NOT NULL,
  mrp_inr INTEGER NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  order_id TEXT PRIMARY KEY,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  customer_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  courier TEXT NOT NULL DEFAULT '',
  awb TEXT NOT NULL DEFAULT '',
  pincode TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL,
  total INTEGER NOT NULL,
  customer_note TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
  delivery_address TEXT NOT NULL DEFAULT '',
  return_reason TEXT NOT NULL DEFAULT '',
  status_updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS tickets (
  ticket_id TEXT PRIMARY KEY,
  customer_phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  channel TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGSERIAL PRIMARY KEY,
  session_id TEXT NOT NULL,
  customer_phone TEXT,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  model_used TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  email TEXT UNIQUE,
  phone_e164 TEXT UNIQUE,
  country_code TEXT NOT NULL DEFAULT '',
  national_format TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  pincode TEXT NOT NULL DEFAULT '',
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified_at TIMESTAMPTZ,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id BIGSERIAL PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  address TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_notifications (
  id BIGSERIAL PRIMARY KEY,
  customer_email TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'order',
  order_id TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  email TEXT PRIMARY KEY,
  customer_id BIGINT REFERENCES customers(id) ON DELETE CASCADE,
  is_subscribed BOOLEAN NOT NULL DEFAULT TRUE,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_otp_challenges (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  otp_salt TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  session_token_hash TEXT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_phone_created ON orders (customer_phone, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_awb ON orders (awb) WHERE awb <> '';
CREATE INDEX IF NOT EXISTS idx_tickets_phone_status ON tickets (customer_phone, status);
CREATE INDEX IF NOT EXISTS idx_tickets_status_created ON tickets (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_session_created ON chat_messages (session_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_user_notifications_email ON user_notifications (customer_email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_cid ON customer_addresses (customer_id, is_default DESC, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_email_unique ON customers (email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_phone_unique ON customers (phone_e164) WHERE phone_e164 IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_email_otp_active ON email_otp_challenges (email, id DESC) WHERE consumed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_auth_sessions_customer ON auth_sessions (customer_id, expires_at DESC);
```

## 100,000-order scale note

- `order_id` uses the B-tree primary key (`O(log N)` lookup).
- `customer_phone` uses a composite B-tree index `(customer_phone, created_at DESC)`, so finding all orders for a customer newest-first is a single selective index scan instead of sorting 100,000 rows.
- `awb` uses a partial B-tree index (`WHERE awb <> ''`), keeping packed orders without AWBs out of the index.
- Hot product catalog and repeat order lookups are fronted by Redis (`backend/cache.py`, with local in-memory TTL fallback when `REDIS_URL` is unset).
