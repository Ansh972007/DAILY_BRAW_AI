"""PostgreSQL repository and connection pool for Daily Brew store, tickets, and chat history."""

from __future__ import annotations

import csv
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from psycopg import errors as pg_errors
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool


class PhoneConflictError(ValueError):
    """Raised when an optional phone number is already linked to another email account."""

from backend.order_service import (
    build_suggested_reply,
    classify_search_query,
    is_late_shipment,
)

DEFAULT_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/daily_brew"

SCHEMA_SQL = """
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
  customer_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  courier TEXT NOT NULL DEFAULT '',
  awb TEXT NOT NULL DEFAULT '',
  pincode TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL,
  total INTEGER NOT NULL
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

ALTER TABLE customers ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS address TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS pincode TEXT NOT NULL DEFAULT '';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
ALTER TABLE customers ALTER COLUMN phone_e164 DROP NOT NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_email TEXT;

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
CREATE INDEX IF NOT EXISTS idx_orders_email_created ON orders (customer_email, created_at DESC) WHERE customer_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_awb ON orders (awb) WHERE awb <> '';
CREATE INDEX IF NOT EXISTS idx_tickets_phone_status ON tickets (customer_phone, status);
CREATE INDEX IF NOT EXISTS idx_tickets_status_created ON tickets (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_session_created ON chat_messages (session_id, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_email_unique ON customers (email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_email_otp_active ON email_otp_challenges (email, id DESC);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_customer ON auth_sessions (customer_id, expires_at DESC);
"""

SEED_PRODUCTS = [
    ("CB-CLASSIC-6PK", "Daily Brew Classic Cold Brew (200 ml x 6 pack)", "cold_brew", 540, 600, 120),
    ("CB-HAZELNUT-6PK", "Daily Brew Hazelnut Cold Brew (200 ml x 6 pack)", "cold_brew", 570, 630, 85),
    ("BEANS-250G", "Daily Brew Roasted Coffee Beans (250g)", "beans", 399, 449, 150),
    ("INSTANT-PACK", "Daily Brew Instant Coffee", "instant", 249, 299, 200),
]


def get_database_url() -> str:
    """Return configured PostgreSQL connection URL."""
    load_dotenv()
    url = os.getenv("DATABASE_URL", "").strip()
    return url or DEFAULT_DATABASE_URL


class PostgresStore:
    """Thread-safe pooled PostgreSQL repository for Part C orders/tickets and assistant store."""

    def __init__(self, database_url: str | None = None, min_size: int = 1, max_size: int = 10) -> None:
        self.database_url = database_url or get_database_url()
        self.pool = ConnectionPool(
            conninfo=self.database_url,
            min_size=min_size,
            max_size=max_size,
            open=True,
            kwargs={"row_factory": dict_row},
        )

    def close(self) -> None:
        self.pool.close()

    def init_schema(self) -> None:
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(SCHEMA_SQL)
            conn.commit()

    def seed_from_csv(
        self,
        orders_csv: str | Path = "data/orders.csv",
        tickets_csv: str | Path = "data/tickets.csv",
    ) -> dict[str, int]:
        """Idempotently load products, orders.csv, and tickets.csv into PostgreSQL."""
        orders_rows = list(csv.DictReader(Path(orders_csv).open(encoding="utf-8")))
        tickets_rows = list(csv.DictReader(Path(tickets_csv).open(encoding="utf-8")))

        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.executemany(
                    """
                    INSERT INTO products (sku, name, category, price_inr, mrp_inr, stock_qty)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (sku) DO UPDATE SET
                        name = EXCLUDED.name,
                        category = EXCLUDED.category,
                        price_inr = EXCLUDED.price_inr,
                        mrp_inr = EXCLUDED.mrp_inr,
                        stock_qty = EXCLUDED.stock_qty,
                        updated_at = NOW()
                    """,
                    SEED_PRODUCTS,
                )
                cur.executemany(
                    """
                    INSERT INTO orders (
                        order_id, customer_phone, customer_name, created_at,
                        status, courier, awb, pincode, items, total
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (order_id) DO NOTHING
                    """,
                    [
                        (
                            r["order_id"],
                            r["customer_phone"],
                            r["customer_name"],
                            r["created_at"],
                            r["status"],
                            r["courier"],
                            r["awb"],
                            r["pincode"],
                            r["items"],
                            int(r["total"]),
                        )
                        for r in orders_rows
                    ],
                )
                cur.executemany(
                    """
                    INSERT INTO tickets (
                        ticket_id, customer_phone, created_at, channel, message, status
                    ) VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (ticket_id) DO NOTHING
                    """,
                    [
                        (
                            r["ticket_id"],
                            r["customer_phone"],
                            r["created_at"],
                            r["channel"],
                            r["message"],
                            r["status"],
                        )
                        for r in tickets_rows
                    ],
                )
            conn.commit()
        return {"products": len(SEED_PRODUCTS), "orders": len(orders_rows), "tickets": len(tickets_rows)}

    def search_orders(
        self,
        raw_query: str,
        *,
        now: datetime | None = None,
    ) -> dict[str, Any]:
        """Search by order_id, AWB, or phone and return all that customer's orders newest first."""
        match_type, normalized = classify_search_query(raw_query)
        ref_now = now or datetime.now(timezone.utc)

        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                customer_phone: str | None = None
                if match_type == "order_id":
                    cur.execute(
                        "SELECT customer_phone FROM orders WHERE order_id = %s",
                        (normalized,),
                    )
                    row = cur.fetchone()
                    customer_phone = row["customer_phone"] if row else None
                elif match_type == "awb":
                    cur.execute(
                        "SELECT customer_phone FROM orders WHERE awb = %s LIMIT 1",
                        (normalized,),
                    )
                    row = cur.fetchone()
                    customer_phone = row["customer_phone"] if row else None
                else:
                    customer_phone = normalized

                if not customer_phone:
                    return {"query": raw_query.strip(), "match_type": match_type, "orders": []}

                cur.execute(
                    """
                    SELECT order_id, customer_phone, customer_name, created_at,
                           status, courier, awb, pincode, items, total
                    FROM orders
                    WHERE customer_phone = %s
                    ORDER BY created_at DESC
                    """,
                    (customer_phone,),
                )
                rows = cur.fetchall()

        enriched = []
        for row in rows:
            item = dict(row)
            item["created_at"] = item["created_at"].isoformat()
            item["late_shipment_flag"] = is_late_shipment(
                item["status"], item["created_at"], now=ref_now
            )
            enriched.append(item)

        return {
            "query": raw_query.strip(),
            "match_type": match_type,
            "customer_phone": customer_phone if enriched else None,
            "orders": enriched,
        }

    def get_open_tickets(self, *, now: datetime | None = None, limit: int = 100) -> list[dict[str, Any]]:
        """Return open tickets paired with each customer's latest order, flags, and suggested reply."""
        ref_now = now or datetime.now(timezone.utc)
        bounded_limit = max(1, min(limit, 500))

        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    WITH open_counts AS (
                        SELECT customer_phone, COUNT(*) AS open_ticket_count
                        FROM tickets
                        WHERE status = 'open'
                        GROUP BY customer_phone
                    ),
                    latest_orders AS (
                        SELECT DISTINCT ON (customer_phone)
                            order_id, customer_phone, customer_name, created_at,
                            status, courier, awb, pincode, items, total
                        FROM orders
                        ORDER BY customer_phone, created_at DESC
                    )
                    SELECT
                        t.ticket_id,
                        t.customer_phone,
                        t.created_at AS ticket_created_at,
                        t.channel,
                        t.message,
                        t.status AS ticket_status,
                        oc.open_ticket_count,
                        lo.order_id,
                        lo.customer_name,
                        lo.created_at AS order_created_at,
                        lo.status AS order_status,
                        lo.courier,
                        lo.awb,
                        lo.pincode,
                        lo.items,
                        lo.total
                    FROM tickets t
                    JOIN open_counts oc ON oc.customer_phone = t.customer_phone
                    LEFT JOIN latest_orders lo ON lo.customer_phone = t.customer_phone
                    WHERE t.status = 'open'
                    ORDER BY t.created_at DESC
                    LIMIT %s
                    """,
                    (bounded_limit,),
                )
                rows = cur.fetchall()

        results: list[dict[str, Any]] = []
        for row in rows:
            latest_order: dict[str, Any] | None = None
            if row["order_id"] is not None:
                late_flag = is_late_shipment(
                    row["order_status"], row["order_created_at"], now=ref_now
                )
                latest_order = {
                    "order_id": row["order_id"],
                    "customer_phone": row["customer_phone"],
                    "customer_name": row["customer_name"],
                    "created_at": row["order_created_at"].isoformat(),
                    "status": row["order_status"],
                    "courier": row["courier"],
                    "awb": row["awb"],
                    "pincode": row["pincode"],
                    "items": row["items"],
                    "total": row["total"],
                    "late_shipment_flag": late_flag,
                }
            else:
                late_flag = False

            results.append(
                {
                    "ticket_id": row["ticket_id"],
                    "customer_phone": row["customer_phone"],
                    "created_at": row["ticket_created_at"].isoformat(),
                    "channel": row["channel"],
                    "message": row["message"],
                    "status": row["ticket_status"],
                    "open_ticket_count": int(row["open_ticket_count"]),
                    "multi_open_ticket_flag": int(row["open_ticket_count"]) > 1,
                    "late_shipment_flag": late_flag,
                    "latest_order": latest_order,
                    "suggested_reply": build_suggested_reply(latest_order),
                }
            )
        return results

    def list_products(self) -> list[dict[str, Any]]:
        """Return active store catalog products from PostgreSQL."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT sku, name, category, price_inr, mrp_inr, stock_qty, is_active
                    FROM products
                    WHERE is_active = TRUE
                    ORDER BY sku
                    """
                )
                return [dict(r) for r in cur.fetchall()]

    def append_chat_message(
        self,
        session_id: str,
        role: str,
        content: str,
        *,
        customer_phone: str | None = None,
        model_used: str | None = None,
    ) -> None:
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO chat_messages (session_id, customer_phone, role, content, model_used)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (session_id, customer_phone, role, content, model_used),
                )
            conn.commit()

    def get_session_messages(self, session_id: str, limit: int = 40) -> list[dict[str, Any]]:
        """Return session messages ordered oldest-to-newest up to limit most recent."""
        bounded = max(1, min(limit, 100))
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, session_id, customer_phone, role, content, model_used, created_at
                    FROM chat_messages
                    WHERE session_id = %s
                    ORDER BY id DESC
                    LIMIT %s
                    """,
                    (session_id, bounded),
                )
                rows = [dict(r) for r in cur.fetchall()]
        rows.reverse()
        for row in rows:
            row["created_at"] = row["created_at"].isoformat()
        return rows

    def list_chat_sessions(self, *, prefix: str = "", limit: int = 20) -> list[dict[str, Any]]:
        """List real persisted chat sessions ordered by most recent message."""
        bounded = max(1, min(limit, 50))
        clean_prefix = (prefix or "").strip()
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                if clean_prefix:
                    cur.execute(
                        """
                        WITH agg AS (
                            SELECT session_id,
                                   COUNT(*) AS message_count,
                                   MAX(id) AS latest_id,
                                   MAX(created_at) AS last_at
                            FROM chat_messages
                            WHERE session_id LIKE %s
                            GROUP BY session_id
                        )
                        SELECT a.session_id, a.message_count, a.last_at, m.content AS preview
                        FROM agg a
                        JOIN chat_messages m ON m.id = a.latest_id
                        ORDER BY a.last_at DESC
                        LIMIT %s
                        """,
                        (f"{clean_prefix}%", bounded),
                    )
                else:
                    cur.execute(
                        """
                        WITH agg AS (
                            SELECT session_id,
                                   COUNT(*) AS message_count,
                                   MAX(id) AS latest_id,
                                   MAX(created_at) AS last_at
                            FROM chat_messages
                            GROUP BY session_id
                        )
                        SELECT a.session_id, a.message_count, a.last_at, m.content AS preview
                        FROM agg a
                        JOIN chat_messages m ON m.id = a.latest_id
                        ORDER BY a.last_at DESC
                        LIMIT %s
                        """,
                        (bounded,),
                    )
                rows = [dict(r) for r in cur.fetchall()]
        for row in rows:
            row["message_count"] = int(row["message_count"])
            row["last_at"] = row["last_at"].isoformat()
        return rows

    def clear_session_messages(self, session_id: str) -> int:
        """Delete all saved chat turns for a given session_id."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM chat_messages WHERE session_id = %s", (session_id,))
                deleted = cur.rowcount or 0
            conn.commit()
        return deleted

    def create_email_otp_challenge(
        self,
        *,
        email: str,
        otp_salt: str,
        otp_hash: str,
        expires_at: datetime,
        max_attempts: int = 5,
    ) -> int:
        """Invalidate prior unconsumed challenges for this email and store a hashed OTP challenge."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE email_otp_challenges
                    SET consumed_at = NOW()
                    WHERE email = %s AND consumed_at IS NULL
                    """,
                    (email,),
                )
                cur.execute(
                    """
                    INSERT INTO email_otp_challenges (
                        email, otp_salt, otp_hash, expires_at, max_attempts
                    ) VALUES (%s, %s, %s, %s, %s)
                    RETURNING id
                    """,
                    (email, otp_salt, otp_hash, expires_at, max_attempts),
                )
                challenge_id = int(cur.fetchone()["id"])
            conn.commit()
        return challenge_id

    def get_latest_email_otp_challenge(self, email: str) -> dict[str, Any] | None:
        """Fetch the latest unconsumed OTP challenge for an email."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, email, otp_salt, otp_hash, expires_at,
                           attempts, max_attempts, last_sent_at, consumed_at
                    FROM email_otp_challenges
                    WHERE email = %s AND consumed_at IS NULL
                    ORDER BY id DESC
                    LIMIT 1
                    """,
                    (email,),
                )
                row = cur.fetchone()
        return dict(row) if row is not None else None

    def increment_email_otp_attempt(self, challenge_id: int) -> int:
        """Increment verification attempts for an OTP challenge and return updated count."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE email_otp_challenges
                    SET attempts = attempts + 1
                    WHERE id = %s
                    RETURNING attempts
                    """,
                    (challenge_id,),
                )
                attempts = int(cur.fetchone()["attempts"])
            conn.commit()
        return attempts

    def consume_email_otp_challenge(self, challenge_id: int) -> None:
        """Mark an OTP challenge as consumed so it cannot be reused."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE email_otp_challenges
                    SET consumed_at = NOW()
                    WHERE id = %s AND consumed_at IS NULL
                    """,
                    (challenge_id,),
                )
            conn.commit()

    def get_customer_by_email(self, email: str) -> dict[str, Any] | None:
        """Return customer profile row for a normalized email or None if unregistered."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, email, full_name, phone_e164, address, pincode,
                           email_verified, email_verified_at, created_at, updated_at
                    FROM customers
                    WHERE email = %s
                    """,
                    (email,),
                )
                row = cur.fetchone()
        if row is None:
            return None
        data = dict(row)
        data["email_verified_at"] = data["email_verified_at"].isoformat() if data["email_verified_at"] else None
        data["created_at"] = data["created_at"].isoformat()
        data["updated_at"] = data["updated_at"].isoformat()
        return data

    def update_customer_profile(
        self,
        customer_id: int,
        *,
        email: str,
        full_name: str,
        phone_e164: str | None = None,
        address: str = "",
        pincode: str = "",
    ) -> dict[str, Any]:
        """Update full_name, optional phone_e164, address, and pincode for an authenticated customer."""
        clean_phone = phone_e164.strip() if phone_e164 else None
        clean_address = address.strip()
        clean_pincode = pincode.strip()
        try:
            with self.pool.connection() as conn:
                with conn.cursor() as cur:
                    if clean_phone:
                        cur.execute(
                            "SELECT id FROM customers WHERE phone_e164 = %s AND id <> %s",
                            (clean_phone, customer_id),
                        )
                        if cur.fetchone() is not None:
                            raise PhoneConflictError(
                                "That mobile number is already linked to another Daily Brew account."
                            )
                    cur.execute(
                        """
                        UPDATE customers
                        SET full_name = %s,
                            phone_e164 = %s,
                            address = %s,
                            pincode = %s,
                            updated_at = NOW()
                        WHERE id = %s AND email = %s
                        RETURNING id, email, full_name, phone_e164, address, pincode,
                                  email_verified, email_verified_at, created_at, updated_at
                        """,
                        (full_name, clean_phone, clean_address, clean_pincode, customer_id, email),
                    )
                    row = dict(cur.fetchone())
                conn.commit()
        except pg_errors.UniqueViolation as exc:
            raise PhoneConflictError(
                "That mobile number is already linked to another Daily Brew account."
            ) from exc
        row["email_verified_at"] = row["email_verified_at"].isoformat() if row["email_verified_at"] else None
        row["created_at"] = row["created_at"].isoformat()
        row["updated_at"] = row["updated_at"].isoformat()
        return row

    def get_orders_for_customer(
        self,
        *,
        email: str,
        phone_e164: str | None = None,
        now: datetime | None = None,
    ) -> list[dict[str, Any]]:
        """Return newest-first orders linked to customer_email or linked phone number."""
        ref_now = now or datetime.now(timezone.utc)
        digits = "".join(ch for ch in (phone_e164 or "") if ch.isdigit())
        short_phone = digits[-10:] if len(digits) >= 10 else digits
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                if short_phone:
                    cur.execute(
                        """
                        SELECT order_id, customer_phone, customer_email, customer_name,
                               created_at, status, courier, awb, pincode, items, total
                        FROM orders
                        WHERE customer_email = %s OR customer_phone = %s
                        ORDER BY created_at DESC
                        """,
                        (email, short_phone),
                    )
                else:
                    cur.execute(
                        """
                        SELECT order_id, customer_phone, customer_email, customer_name,
                               created_at, status, courier, awb, pincode, items, total
                        FROM orders
                        WHERE customer_email = %s
                        ORDER BY created_at DESC
                        """,
                        (email,),
                    )
                rows = cur.fetchall()
        orders: list[dict[str, Any]] = []
        for row in rows:
            orders.append(
                {
                    "order_id": row["order_id"],
                    "customer_phone": row["customer_phone"],
                    "customer_email": row.get("customer_email"),
                    "customer_name": row["customer_name"],
                    "created_at": row["created_at"].isoformat(),
                    "status": row["status"],
                    "courier": row["courier"],
                    "awb": row["awb"],
                    "pincode": row["pincode"],
                    "items": row["items"],
                    "total": row["total"],
                    "late_shipment_flag": is_late_shipment(row["status"], row["created_at"], now=ref_now),
                }
            )
        return orders

    def create_customer_order(
        self,
        *,
        order_id: str,
        customer_email: str,
        customer_phone: str,
        customer_name: str,
        items: str,
        total: int,
        pincode: str = "560001",
    ) -> dict[str, Any]:
        """Persist a new storefront order in PostgreSQL so it appears in Order History & Brew Buddy."""
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO orders (
                        order_id, customer_phone, customer_email, customer_name,
                        created_at, status, courier, awb, pincode, items, total
                    )
                    VALUES (%s, %s, %s, %s, NOW(), 'packed', '', '', %s, %s, %s)
                    RETURNING order_id, customer_phone, customer_email, customer_name,
                              created_at, status, courier, awb, pincode, items, total
                    """,
                    (order_id, customer_phone, customer_email, customer_name, pincode, items, int(total)),
                )
                row = dict(cur.fetchone())
            conn.commit()
        row["created_at"] = row["created_at"].isoformat()
        row["late_shipment_flag"] = False
        return row

    def cancel_customer_order(
        self,
        *,
        order_id: str,
        email: str,
        phone_e164: str | None = None,
    ) -> dict[str, Any]:
        """Cancel a customer's packed order (shipped/delivered orders cannot be cancelled)."""
        digits = "".join(ch for ch in (phone_e164 or "") if ch.isdigit())
        short_phone = digits[-10:] if len(digits) >= 10 else digits
        norm_id = (order_id or "").strip().upper()
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT order_id, customer_phone, customer_email, customer_name,
                           created_at, status, courier, awb, pincode, items, total
                    FROM orders
                    WHERE order_id = %s
                      AND (customer_email = %s OR (%s <> '' AND customer_phone = %s))
                    """,
                    (norm_id, email, short_phone, short_phone),
                )
                existing = cur.fetchone()
                if existing is None:
                    raise KeyError(f"Order {norm_id} was not found on your account.")
                if str(existing["status"]).lower() != "packed":
                    raise ValueError(
                        f"Order {norm_id} is '{existing['status']}' and can only be cancelled while still 'packed'."
                    )
                cur.execute(
                    """
                    UPDATE orders
                    SET status = 'cancelled'
                    WHERE order_id = %s
                    RETURNING order_id, customer_phone, customer_email, customer_name,
                              created_at, status, courier, awb, pincode, items, total
                    """,
                    (norm_id,),
                )
                updated = dict(cur.fetchone())
            conn.commit()
        updated["created_at"] = updated["created_at"].isoformat()
        updated["late_shipment_flag"] = False
        return updated

    def upsert_verified_email_customer(
        self,
        *,
        email: str,
        full_name: str = "",
        phone_e164: str | None = None,
        address: str = "",
        pincode: str = "",
    ) -> tuple[dict[str, Any], bool]:
        """Find or create a customer by unique normalized email and mark email_verified=TRUE."""
        clean_phone = phone_e164.strip() if phone_e164 else None
        clean_address = address.strip()
        clean_pincode = pincode.strip()
        try:
            with self.pool.connection() as conn:
                with conn.cursor() as cur:
                    if clean_phone:
                        cur.execute(
                            "SELECT id, email FROM customers WHERE phone_e164 = %s AND (email IS NULL OR email <> %s)",
                            (clean_phone, email),
                        )
                        conflict = cur.fetchone()
                        if conflict is not None:
                            raise PhoneConflictError(
                                "That mobile number is already linked to another Daily Brew account. Leave it blank or enter a different number."
                            )

                    cur.execute("SELECT id FROM customers WHERE email = %s", (email,))
                    existed = cur.fetchone() is not None
                    cur.execute(
                        """
                        INSERT INTO customers (
                            email, full_name, phone_e164, address, pincode,
                            email_verified, email_verified_at, updated_at
                        )
                        VALUES (%s, %s, %s, %s, %s, TRUE, NOW(), NOW())
                        ON CONFLICT (email) WHERE email IS NOT NULL DO UPDATE SET
                            full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), customers.full_name),
                            phone_e164 = COALESCE(NULLIF(EXCLUDED.phone_e164, ''), customers.phone_e164),
                            address = COALESCE(NULLIF(EXCLUDED.address, ''), customers.address),
                            pincode = COALESCE(NULLIF(EXCLUDED.pincode, ''), customers.pincode),
                            email_verified = TRUE,
                            email_verified_at = NOW(),
                            updated_at = NOW()
                        RETURNING id, email, full_name, phone_e164, address, pincode,
                                  email_verified, email_verified_at, created_at
                        """,
                        (email, full_name, clean_phone, clean_address, clean_pincode),
                    )
                    row = dict(cur.fetchone())
                conn.commit()
        except pg_errors.UniqueViolation as exc:
            raise PhoneConflictError(
                "That mobile number is already linked to another Daily Brew account. Leave it blank or enter a different number."
            ) from exc
        row["email_verified_at"] = row["email_verified_at"].isoformat() if row["email_verified_at"] else None
        row["created_at"] = row["created_at"].isoformat()
        return row, (not existed)

    def create_auth_session(
        self,
        *,
        session_token_hash: str,
        customer_id: int,
        csrf_token: str,
        expires_at: datetime,
    ) -> None:
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO auth_sessions (session_token_hash, customer_id, csrf_token, expires_at)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (session_token_hash, customer_id, csrf_token, expires_at),
                )
            conn.commit()

    def get_auth_session(self, session_token_hash: str) -> dict[str, Any] | None:
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT s.session_token_hash, s.csrf_token, s.expires_at, s.revoked_at,
                           c.id AS customer_id, c.email, c.full_name,
                           c.phone_e164, c.address, c.pincode, c.email_verified,
                           c.email_verified_at, c.created_at
                    FROM auth_sessions s
                    JOIN customers c ON c.id = s.customer_id
                    WHERE s.session_token_hash = %s
                      AND s.revoked_at IS NULL
                      AND s.expires_at > NOW()
                    """,
                    (session_token_hash,),
                )
                row = cur.fetchone()
        if row is None:
            return None
        data = dict(row)
        data["expires_at"] = data["expires_at"].isoformat()
        data["email_verified_at"] = (
            data["email_verified_at"].isoformat() if data.get("email_verified_at") else None
        )
        data["created_at"] = data["created_at"].isoformat() if data.get("created_at") else None
        return data

    def revoke_auth_session(self, session_token_hash: str) -> None:
        with self.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE auth_sessions
                    SET revoked_at = NOW()
                    WHERE session_token_hash = %s AND revoked_at IS NULL
                    """,
                    (session_token_hash,),
                )
            conn.commit()
