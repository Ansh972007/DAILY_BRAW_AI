"""Create PostgreSQL database (if missing), apply schema, and seed orders/tickets/products."""

from __future__ import annotations

import sys
from pathlib import Path
from urllib.parse import urlparse, urlunparse

import psycopg

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.db import PostgresStore, get_database_url


def ensure_database_exists(database_url: str) -> None:
    """Connect to the maintenance 'postgres' DB and create the target database if absent."""
    parsed = urlparse(database_url)
    target_db = parsed.path.lstrip("/") or "daily_brew"
    admin_url = urlunparse(parsed._replace(path="/postgres"))

    with psycopg.connect(admin_url, autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (target_db,))
            if cur.fetchone() is None:
                # Database name is validated to alphanumeric/underscore only.
                safe_name = "".join(ch for ch in target_db if ch.isalnum() or ch == "_")
                cur.execute(f'CREATE DATABASE "{safe_name}"')


def main() -> None:
    db_url = get_database_url()
    ensure_database_exists(db_url)
    store = PostgresStore(db_url)
    try:
        store.init_schema()
        counts = store.seed_from_csv("data/orders.csv", "data/tickets.csv")
        print(f"Seeded PostgreSQL successfully: {counts}")
    finally:
        store.close()


if __name__ == "__main__":
    main()
