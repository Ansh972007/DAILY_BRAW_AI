"""Tests for Part C Order Support business logic and FastAPI endpoints."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.cache import InMemoryTTLCache
from backend.key_shelf import KeyShelf
from backend.order_service import build_suggested_reply, classify_search_query, is_late_shipment
from scripts.generate_data import generate_datasets

ROOT = Path(__file__).resolve().parent.parent


class FakeOrderStore:
    """In-memory test double mimicking PostgresStore for fast unit/API tests."""

    def __init__(self) -> None:
        self.orders = [
            {
                "order_id": "DB10233",
                "customer_phone": "9876500011",
                "customer_name": "Asha R",
                "created_at": "2026-11-25T09:05:00+00:00",
                "status": "packed",
                "courier": "",
                "awb": "",
                "pincode": "560034",
                "items": "Instant Coffee x3",
                "total": 747,
                "late_shipment_flag": False,
            },
            {
                "order_id": "DB10231",
                "customer_phone": "9876500011",
                "customer_name": "Asha R",
                "created_at": "2026-11-20T10:12:00+00:00",
                "status": "shipped",
                "courier": "Delhivery",
                "awb": "DL883201",
                "pincode": "560034",
                "items": "Cold Brew 6-pack x1",
                "total": 540,
                "late_shipment_flag": True,
            },
        ]
        self.products = [
            {
                "sku": "CB-CLASSIC-6PK",
                "name": "Daily Brew Classic Cold Brew (200 ml x 6 pack)",
                "category": "cold_brew",
                "price_inr": 540,
                "mrp_inr": 600,
                "stock_qty": 120,
                "is_active": True,
            }
        ]
        self.messages: list[dict] = []

    def search_orders(self, raw_query: str) -> dict:
        match_type, norm = classify_search_query(raw_query)
        if norm in {"DB10231", "DB10233", "DL883201", "9876500011"}:
            return {
                "query": raw_query.strip(),
                "match_type": match_type,
                "customer_phone": "9876500011",
                "orders": self.orders,
            }
        return {"query": raw_query.strip(), "match_type": match_type, "customer_phone": None, "orders": []}

    def get_open_tickets(self, limit: int = 100) -> list[dict]:
        latest = self.orders[0]
        return [
            {
                "ticket_id": "T503",
                "customer_phone": "9876500011",
                "created_at": "2026-12-13T18:00:00+00:00",
                "channel": "whatsapp",
                "message": "Tracking link hasn't updated.",
                "status": "open",
                "open_ticket_count": 2,
                "multi_open_ticket_flag": True,
                "late_shipment_flag": False,
                "latest_order": latest,
                "suggested_reply": build_suggested_reply(latest),
            }
        ][:limit]

    def list_products(self) -> list[dict]:
        return self.products

    def append_chat_message(self, session_id: str, role: str, content: str, **_kwargs) -> None:
        self.messages.append({"session_id": session_id, "role": role, "content": content, "created_at": "2026-12-14T11:00:00+00:00"})

    def get_session_messages(self, session_id: str, limit: int = 40) -> list[dict]:
        return [m for m in self.messages if m["session_id"] == session_id][-limit:]

    def close(self) -> None:
        return None


def test_classify_search_query_variants() -> None:
    assert classify_search_query("db10231") == ("order_id", "DB10231")
    assert classify_search_query("DL883201") == ("awb", "DL883201")
    assert classify_search_query("+91 98765-00011") == ("phone", "9876500011")
    with pytest.raises(ValueError):
        classify_search_query("   ")


def test_late_shipment_flag_pins_reference_clock() -> None:
    ref_now = datetime(2026, 11, 28, 12, 0, 0, tzinfo=timezone.utc)
    assert is_late_shipment("shipped", "2026-11-20T10:12:00", now=ref_now) is True
    assert is_late_shipment("shipped", "2026-11-25T10:12:00", now=ref_now) is False
    assert is_late_shipment("delivered", "2026-11-01T10:12:00", now=ref_now) is False
    assert is_late_shipment("packed", "2026-11-01T10:12:00", now=ref_now) is False


def test_suggested_replies_cover_all_four_statuses() -> None:
    for status in ("packed", "shipped", "delivered", "returned"):
        reply = build_suggested_reply(
            {
                "order_id": "DB10231",
                "customer_name": "Asha R",
                "status": status,
                "courier": "Delhivery",
                "awb": "DL883201",
                "late_shipment_flag": status == "shipped",
            }
        )
        assert "DB10231" in reply
        if status == "shipped":
            assert "7 days" in reply


def test_generated_csv_files_exist_with_1000_orders_and_seed_rows(tmp_path: Path) -> None:
    orders_p, tickets_p = generate_datasets(output_dir=tmp_path, total_orders=1000, total_tickets=120)
    order_lines = orders_p.read_text(encoding="utf-8").splitlines()
    ticket_lines = tickets_p.read_text(encoding="utf-8").splitlines()
    assert len(order_lines) == 1001
    assert len(ticket_lines) == 121
    assert "DB10231,9876500011,Asha R" in order_lines[1]
    assert "T501,9876500011" in ticket_lines[1]


def test_part_c_fastapi_routes_search_tickets_and_html() -> None:
    app = create_app(store=FakeOrderStore(), cache=InMemoryTTLCache(), key_shelf=KeyShelf())
    with TestClient(app) as client:
        html_resp = client.get("/?q=9876500011")
        assert html_resp.status_code == 200
        assert "DB10233" in html_resp.text
        assert "2 Open Tickets" in html_resp.text
        assert "<textarea" in html_resp.text

        api_resp = client.get("/api/search", params={"q": "DL883201"})
        assert api_resp.status_code == 200
        body = api_resp.json()
        assert body["match_type"] == "awb"
        assert [o["order_id"] for o in body["orders"]] == ["DB10233", "DB10231"]

        tickets_resp = client.get("/api/tickets/open")
        assert tickets_resp.status_code == 200
        t = tickets_resp.json()["tickets"][0]
        assert t["multi_open_ticket_flag"] is True
        assert isinstance(t["suggested_reply"], str)
