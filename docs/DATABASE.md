# DATABASE.md

Phase 0: no database file yet. Planned Part C schema.

## Source files (Phase 3)

- `data/orders.csv` — grown to ~1,000 rows from the PDF sample
- `data/tickets.csv` — includes the two sample tickets plus generated extras (enough to exercise multi-open-ticket flags)
- `data/daily_brew.sqlite` — generated, gitignored

Sample columns (PDF):

```text
orders: order_id, customer_phone, customer_name, created_at, status, courier, awb, pincode, items, total
tickets: ticket_id, customer_phone, created_at, channel, message, status
```

Statuses used for replies: `packed`, `shipped`, `delivered`, `returned` (and generated extras such as `placed` only if reply templates cover them — default is to stick to the four named in the PDF).

## SQLite schema (planned)

```sql
CREATE TABLE orders (
  order_id TEXT PRIMARY KEY,
  customer_phone TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL,
  courier TEXT,
  awb TEXT,
  pincode TEXT,
  items TEXT,
  total INTEGER
);

CREATE TABLE tickets (
  ticket_id TEXT PRIMARY KEY,
  customer_phone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  channel TEXT,
  message TEXT,
  status TEXT NOT NULL
);

CREATE INDEX idx_orders_phone ON orders(customer_phone);
CREATE INDEX idx_orders_awb ON orders(awb);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_tickets_phone_status ON tickets(customer_phone, status);
```

## 100,000-order note (to be copied into README in Phase 3)

Equality search on `order_id` uses the primary key. Phone and AWB use secondary indexes. Newest-first is `ORDER BY created_at DESC` after a selective index lookup, not a full table sort of 1e5 rows for a single customer. CSV-only linear scan would be the slow path; that is why SQLite is used.

## Brew Buddy

No database. KB is files on disk. Eval results are JSON artifacts.
