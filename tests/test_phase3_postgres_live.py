"""Live integration tests against local PostgreSQL daily_brew database."""

from __future__ import annotations

from datetime import datetime, timezone

import psycopg
import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.db import PostgresStore, get_database_url


def _postgres_available() -> bool:
    try:
        with psycopg.connect(get_database_url(), connect_timeout=2):
            return True
    except Exception:
        return False


pytestmark = pytest.mark.skipif(
    not _postgres_available(),
    reason="Local PostgreSQL database is not reachable on DATABASE_URL.",
)


def test_live_postgres_orders_tickets_products_and_fastapi_routes() -> None:
    store = PostgresStore()
    try:
        res_phone = store.search_orders(
            "9876500011", now=datetime(2026, 11, 28, 12, 0, 0, tzinfo=timezone.utc)
        )
        assert res_phone["match_type"] == "phone"
        orders = res_phone["orders"]
        ids = [o["order_id"] for o in orders]
        assert "DB10233" in ids and "DB10231" in ids
        assert ids.index("DB10233") < ids.index("DB10231")

        # Verify strict newest-first ordering across all returned rows.
        timestamps = [o["created_at"] for o in orders]
        assert timestamps == sorted(timestamps, reverse=True)

        db10231 = next(o for o in orders if o["order_id"] == "DB10231")
        assert db10231["late_shipment_flag"] is True

        res_awb = store.search_orders("DL883201")
        assert res_awb["match_type"] == "awb"
        assert [o["order_id"] for o in res_awb["orders"]] == ids

        tickets = store.get_open_tickets(limit=200)
        assert len(tickets) > 0
        asha_tickets = [t for t in tickets if t["customer_phone"] == "9876500011"]
        assert len(asha_tickets) >= 2
        assert asha_tickets[0]["multi_open_ticket_flag"] is True
    finally:
        store.close()

    with TestClient(create_app()) as client:
        r_home = client.get("/?q=DB10231")
        assert r_home.status_code == 200
        assert "Asha R" in r_home.text
        assert "Shipped &gt; 7 Days" in r_home.text

        r_api = client.get("/api/search", params={"q": "DB10231"})
        assert r_api.status_code == 200
        api_ids = [o["order_id"] for o in r_api.json()["orders"]]
        assert "DB10233" in api_ids and "DB10231" in api_ids
        assert api_ids.index("DB10233") < api_ids.index("DB10231")

        r_prod = client.get("/api/products")
        assert r_prod.status_code == 200
        assert len(r_prod.json()["products"]) == 4

        r_health = client.get("/api/health")
        assert r_health.status_code == 200
        assert r_health.json()["status"] == "ok"
