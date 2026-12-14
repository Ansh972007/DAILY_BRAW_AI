"""Automated tests for Email OTP authentication (mock email provider; zero real emails)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.cache import InMemoryTTLCache
from backend.db import PhoneConflictError, PostgresStore, get_database_url
from backend.email_config import EmailConfigError, SmtpSettings, load_smtp_settings
from backend.email_service import (
    MockEmailProvider,
    _build_newsletter_showcase_message,
    _build_otp_message,
    generate_otp_code,
    hash_otp,
    normalize_email,
    verify_otp_hash,
)
from backend.key_shelf import KeyShelf, ModelSlot
from backend.order_service import classify_search_query


class FakeEmailAuthStore:
    """In-memory double of PostgresStore auth + order methods for isolated API tests."""

    def __init__(self) -> None:
        self.customers_by_email: dict[str, dict] = {}
        self.addresses_by_cid: dict[int, list[dict]] = {}
        self.challenges: dict[int, dict] = {}
        self.sessions: dict[str, dict] = {}
        self.notifications: list[dict] = []
        self.subscriptions: dict[str, dict] = {}
        self._next_customer_id = 1
        self._next_addr_id = 1
        self._next_challenge_id = 1
        self._next_notif_id = 1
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
            }
        ]
        self.messages: list[dict] = []

    def create_email_otp_challenge(
        self,
        *,
        email: str,
        otp_salt: str,
        otp_hash: str,
        expires_at: datetime,
        max_attempts: int = 5,
    ) -> int:
        for ch in self.challenges.values():
            if ch["email"] == email and ch["consumed_at"] is None:
                ch["consumed_at"] = datetime.now(timezone.utc)
        cid = self._next_challenge_id
        self._next_challenge_id += 1
        self.challenges[cid] = {
            "id": cid,
            "email": email,
            "otp_salt": otp_salt,
            "otp_hash": otp_hash,
            "expires_at": expires_at,
            "attempts": 0,
            "max_attempts": max_attempts,
            "last_sent_at": datetime.now(timezone.utc),
            "consumed_at": None,
        }
        return cid

    def get_latest_email_otp_challenge(self, email: str) -> dict | None:
        matches = [
            ch
            for ch in self.challenges.values()
            if ch["email"] == email and ch["consumed_at"] is None
        ]
        return matches[-1] if matches else None

    def increment_email_otp_attempt(self, challenge_id: int) -> int:
        self.challenges[challenge_id]["attempts"] += 1
        return self.challenges[challenge_id]["attempts"]

    def consume_email_otp_challenge(self, challenge_id: int) -> None:
        if challenge_id in self.challenges and self.challenges[challenge_id]["consumed_at"] is None:
            self.challenges[challenge_id]["consumed_at"] = datetime.now(timezone.utc)

    def upsert_verified_email_customer(
        self,
        *,
        email: str,
        full_name: str = "",
        phone_e164: str | None = None,
        address: str = "",
        pincode: str = "",
    ) -> tuple[dict, bool]:
        if phone_e164:
            conflict = next(
                (c for c in self.customers_by_email.values() if c["phone_e164"] == phone_e164 and c["email"] != email),
                None,
            )
            if conflict is not None:
                raise PhoneConflictError("That mobile number is already linked to another Daily Brew account.")

        existing = self.customers_by_email.get(email)
        now_iso = datetime.now(timezone.utc).isoformat()
        if existing is None:
            customer = {
                "id": self._next_customer_id,
                "email": email,
                "full_name": full_name,
                "phone_e164": phone_e164,
                "address": address,
                "pincode": pincode,
                "email_verified": True,
                "email_verified_at": now_iso,
                "created_at": now_iso,
            }
            self._next_customer_id += 1
            self.customers_by_email[email] = customer
            out = dict(customer)
            out["is_subscribed"] = self.is_email_subscribed(email)
            return out, True

        if full_name:
            existing["full_name"] = full_name
        if phone_e164:
            existing["phone_e164"] = phone_e164
        if address:
            existing["address"] = address
        if pincode:
            existing["pincode"] = pincode
        existing["email_verified"] = True
        existing["email_verified_at"] = now_iso
        out = dict(existing)
        out["is_subscribed"] = self.is_email_subscribed(email)
        return out, False

    def create_auth_session(
        self,
        *,
        session_token_hash: str,
        customer_id: int,
        csrf_token: str,
        expires_at: datetime,
    ) -> None:
        self.sessions[session_token_hash] = {
            "session_token_hash": session_token_hash,
            "customer_id": customer_id,
            "csrf_token": csrf_token,
            "expires_at": expires_at,
            "revoked_at": None,
        }

    def get_auth_session(self, session_token_hash: str) -> dict | None:
        sess = self.sessions.get(session_token_hash)
        if sess is None or sess["revoked_at"] is not None:
            return None
        if sess["expires_at"] <= datetime.now(timezone.utc):
            return None
        customer = next(
            (c for c in self.customers_by_email.values() if c["id"] == sess["customer_id"]),
            None,
        )
        if customer is None:
            return None
        return {
            **sess,
            "expires_at": sess["expires_at"].isoformat(),
            "email": customer["email"],
            "full_name": customer["full_name"],
            "phone_e164": customer["phone_e164"],
            "address": customer.get("address", ""),
            "pincode": customer.get("pincode", ""),
            "addresses": self.get_customer_addresses(customer["id"]),
            "email_verified": customer["email_verified"],
            "is_subscribed": self.is_email_subscribed(customer["email"]),
        }

    def revoke_auth_session(self, session_token_hash: str) -> None:
        if session_token_hash in self.sessions:
            self.sessions[session_token_hash]["revoked_at"] = datetime.now(timezone.utc)

    def get_customer_by_email(self, email: str) -> dict | None:
        if email not in self.customers_by_email:
            return None
        cust = dict(self.customers_by_email[email])
        cust["addresses"] = self.get_customer_addresses(cust["id"])
        cust["is_subscribed"] = self.is_email_subscribed(email)
        return cust

    def get_customer_addresses(self, customer_id: int) -> list[dict]:
        return [dict(a) for a in self.addresses_by_cid.get(customer_id, [])]

    def add_customer_address(
        self, customer_id: int, *, label: str, address: str, pincode: str, is_default: bool = True
    ) -> dict:
        bucket = self.addresses_by_cid.setdefault(customer_id, [])
        make_def = bool(is_default or not bucket)
        if make_def:
            for item in bucket:
                item["is_default"] = False
        entry = {
            "id": self._next_addr_id,
            "label": label,
            "address": address,
            "pincode": pincode,
            "is_default": make_def,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._next_addr_id += 1
        bucket.insert(0, entry)
        if make_def:
            for c in self.customers_by_email.values():
                if c["id"] == customer_id:
                    c["address"] = address
                    c["pincode"] = pincode
        return dict(entry)

    def set_default_customer_address(self, customer_id: int, address_id: int) -> list[dict]:
        bucket = self.addresses_by_cid.get(customer_id, [])
        target = next((a for a in bucket if a["id"] == address_id), None)
        if target is None:
            raise KeyError("Saved address was not found on your account.")
        for item in bucket:
            item["is_default"] = item["id"] == address_id
        for c in self.customers_by_email.values():
            if c["id"] == customer_id:
                c["address"] = target["address"]
                c["pincode"] = target["pincode"]
        return self.get_customer_addresses(customer_id)

    def delete_customer_address(self, customer_id: int, address_id: int) -> list[dict]:
        bucket = self.addresses_by_cid.get(customer_id, [])
        target = next((a for a in bucket if a["id"] == address_id), None)
        if target is None:
            raise KeyError("Saved address was not found on your account.")
        bucket.remove(target)
        if target["is_default"] and bucket:
            bucket[0]["is_default"] = True
        for c in self.customers_by_email.values():
            if c["id"] == customer_id:
                c["address"] = bucket[0]["address"] if bucket else ""
                c["pincode"] = bucket[0]["pincode"] if bucket else ""
        return self.get_customer_addresses(customer_id)

    def update_customer_profile(
        self,
        customer_id: int,
        *,
        email: str,
        full_name: str,
        phone_e164: str | None = None,
        address: str = "",
        pincode: str = "",
    ) -> dict:
        if phone_e164:
            conflict = next(
                (c for c in self.customers_by_email.values() if c["phone_e164"] == phone_e164 and c["id"] != customer_id),
                None,
            )
            if conflict is not None:
                raise PhoneConflictError("That mobile number is already linked to another Daily Brew account.")
        cust = self.customers_by_email[email]
        cust["full_name"] = full_name
        cust["phone_e164"] = phone_e164
        cust["address"] = address
        cust["pincode"] = pincode
        if address and pincode:
            bucket = self.addresses_by_cid.setdefault(customer_id, [])
            def_item = next((a for a in bucket if a["is_default"]), None)
            if def_item:
                def_item["address"] = address
                def_item["pincode"] = pincode
            else:
                self.add_customer_address(customer_id, label="Primary", address=address, pincode=pincode, is_default=True)
        res = dict(cust)
        res["addresses"] = self.get_customer_addresses(customer_id)
        res["is_subscribed"] = self.is_email_subscribed(email)
        return res

    def get_orders_for_customer(self, *, email: str, phone_e164: str | None = None) -> list[dict]:
        digits = "".join(ch for ch in (phone_e164 or "") if ch.isdigit())
        short = digits[-10:] if len(digits) >= 10 else digits
        return [
            o
            for o in self.orders
            if o.get("customer_email") == email or (short and o.get("customer_phone") == short)
        ]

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
        customer_note: str = "",
        payment_method: str = "Cash on Delivery",
        delivery_address: str = "",
    ) -> dict:
        order = {
            "order_id": order_id,
            "customer_phone": customer_phone,
            "customer_email": customer_email,
            "customer_name": customer_name,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "status": "packed",
            "courier": "",
            "awb": "",
            "pincode": pincode,
            "items": items,
            "total": total,
            "customer_note": customer_note,
            "payment_method": payment_method,
            "delivery_address": delivery_address,
            "late_shipment_flag": False,
        }
        self.orders.insert(0, order)
        return order

    def update_customer_order_note(
        self, *, order_id: str, email: str, phone_e164: str | None = None, customer_note: str = ""
    ) -> dict:
        target = next((o for o in self.orders if o["order_id"] == order_id), None)
        if target is None:
            raise KeyError(f"Order {order_id} was not found on your account.")
        if target["status"] != "packed":
            raise ValueError(f"Order {order_id} is '{target['status']}' and notes can only be edited while 'packed'.")
        elapsed = (datetime.now(timezone.utc) - datetime.fromisoformat(target["created_at"])).total_seconds()
        if elapsed > 120:
            raise ValueError(f"The 2-minute window to edit the order note for {order_id} has expired.")
        target["customer_note"] = customer_note
        return dict(target)

    def cancel_customer_order(self, *, order_id: str, email: str, phone_e164: str | None = None) -> dict:
        target = next((o for o in self.orders if o["order_id"] == order_id), None)
        if target is None:
            raise KeyError(f"Order {order_id} was not found on your account.")
        if target["status"] != "packed":
            raise ValueError(f"Order {order_id} is '{target['status']}' and cannot be cancelled.")
        elapsed = (datetime.now(timezone.utc) - datetime.fromisoformat(target["created_at"])).total_seconds()
        if elapsed > 120:
            raise ValueError(f"The 2-minute cancellation window for {order_id} has expired.")
        target["status"] = "cancelled"
        target["status_updated_at"] = datetime.now(timezone.utc).isoformat()
        return dict(target)

    def ship_customer_order(self, *, order_id: str, email: str, phone_e164: str | None = None) -> dict:
        target = next((o for o in self.orders if o["order_id"] == order_id), None)
        if target is None:
            raise KeyError(f"Order {order_id} was not found on your account.")
        if target["status"] != "packed":
            raise ValueError(f"Order {order_id} must be 'packed' before dispatching as shipped.")
        target["status"] = "shipped"
        target["courier"] = target.get("courier") or "Delhivery Express"
        target["awb"] = target.get("awb") or "DLV543210"
        target["status_updated_at"] = datetime.now(timezone.utc).isoformat()
        return dict(target)

    def deliver_customer_order(self, *, order_id: str, email: str, phone_e164: str | None = None) -> dict:
        target = next((o for o in self.orders if o["order_id"] == order_id), None)
        if target is None:
            raise KeyError(f"Order {order_id} was not found on your account.")
        if target["status"] != "shipped":
            raise ValueError(f"Order {order_id} must be 'shipped' before marking delivered.")
        target["status"] = "delivered"
        target["status_updated_at"] = datetime.now(timezone.utc).isoformat()
        return dict(target)

    def return_customer_order(
        self,
        *,
        order_id: str,
        email: str,
        phone_e164: str | None = None,
        reason: str = "Customer requested return",
    ) -> dict:
        target = next((o for o in self.orders if o["order_id"] == order_id), None)
        if target is None:
            raise KeyError(f"Order {order_id} was not found on your account.")
        if target["status"] != "delivered":
            raise ValueError(f"Order {order_id} must be 'delivered' before requesting a return.")
        target["status"] = "returned"
        target["return_reason"] = (reason or "Customer requested return").strip()[:240]
        target["status_updated_at"] = datetime.now(timezone.utc).isoformat()
        return dict(target)

    def create_notification(
        self,
        customer_email: str,
        *,
        title: str,
        message: str,
        category: str = "order",
        order_id: str = "",
    ) -> dict:
        row = {
            "id": self._next_notif_id,
            "customer_email": customer_email.strip().lower(),
            "title": title,
            "message": message,
            "category": category,
            "order_id": order_id,
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._next_notif_id += 1
        self.notifications.insert(0, row)
        return dict(row)

    def list_notifications(self, customer_email: str, limit: int = 40) -> dict:
        norm = customer_email.strip().lower()
        items = [dict(n) for n in self.notifications if n["customer_email"] == norm][:limit]
        unread = sum(1 for n in self.notifications if n["customer_email"] == norm and not n["is_read"])
        return {"notifications": items, "unread_count": unread}

    def mark_notification_read(self, customer_email: str, notif_id: int) -> None:
        norm = customer_email.strip().lower()
        for n in self.notifications:
            if n["customer_email"] == norm and n["id"] == notif_id:
                n["is_read"] = True

    def mark_all_notifications_read(self, customer_email: str) -> None:
        norm = customer_email.strip().lower()
        for n in self.notifications:
            if n["customer_email"] == norm:
                n["is_read"] = True

    def is_email_subscribed(self, email: str) -> bool:
        entry = self.subscriptions.get((email or "").strip().lower())
        return bool(entry and entry.get("is_subscribed"))

    def set_newsletter_subscription(self, customer_id: int, email: str, *, subscribed: bool) -> dict:
        norm = email.strip().lower()
        now_iso = datetime.now(timezone.utc).isoformat()
        entry = self.subscriptions.setdefault(
            norm,
            {"email": norm, "customer_id": customer_id, "subscribed_at": None, "unsubscribed_at": None},
        )
        entry["is_subscribed"] = bool(subscribed)
        if subscribed:
            entry["subscribed_at"] = now_iso
        else:
            entry["unsubscribed_at"] = now_iso
        return dict(entry)

    def search_orders(self, raw_query: str) -> dict:
        match_type, norm = classify_search_query(raw_query)
        matched = [o for o in self.orders if o["customer_phone"] == norm or o["order_id"] == norm]
        return {"query": raw_query, "match_type": match_type, "orders": matched}

    def list_products(self) -> list[dict]:
        return [
            {
                "sku": "CB-CLASSIC-6PK",
                "name": "Daily Brew Classic Cold Brew (200 ml x 6 pack)",
                "category": "cold_brew",
                "price_inr": 540,
                "mrp_inr": 600,
                "stock_qty": 120,
                "is_active": True,
            },
            {
                "sku": "BEANS-250G",
                "name": "Daily Brew Roasted Coffee Beans (250g)",
                "category": "beans",
                "price_inr": 399,
                "mrp_inr": 449,
                "stock_qty": 150,
                "is_active": True,
            },
        ]

    def get_session_messages(self, session_id: str, limit: int = 40) -> list[dict]:
        return [m for m in self.messages if m["session_id"] == session_id][-limit:]

    def list_chat_sessions(self, *, prefix: str = "", limit: int = 20) -> list[dict]:
        grouped: dict[str, list[dict]] = {}
        for m in self.messages:
            if not prefix or m["session_id"].startswith(prefix):
                grouped.setdefault(m["session_id"], []).append(m)
        return [
            {
                "session_id": sid,
                "message_count": len(turns),
                "last_at": turns[-1]["created_at"],
                "preview": turns[-1]["content"],
            }
            for sid, turns in list(grouped.items())[:limit]
        ]

    def clear_session_messages(self, session_id: str) -> int:
        before = len(self.messages)
        self.messages = [m for m in self.messages if m["session_id"] != session_id]
        return before - len(self.messages)

    def append_chat_message(
        self,
        session_id: str,
        role: str,
        content: str,
        *,
        customer_phone: str | None = None,
        model_used: str | None = None,
    ) -> None:
        self.messages.append(
            {
                "id": len(self.messages) + 1,
                "session_id": session_id,
                "customer_phone": customer_phone,
                "role": role,
                "content": content,
                "model_used": model_used,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )


def _test_settings(*, enabled: bool = True) -> SmtpSettings:
    return SmtpSettings(
        smtp_host="smtp.gmail.com",
        smtp_port=587,
        smtp_user="mailer@example.com",
        smtp_password="test-app-password",
        from_email="mailer@example.com",
        from_name="Daily Brew",
        use_tls=True,
        email_auth_enabled=enabled,
        otp_pepper="test-pepper-secret-0123456789abcdef",
    )


class _OfflineTestKeyShelf(KeyShelf):
    """Deterministic in-memory KeyShelf stub so auth tests never call external LLMs or stall past 120s."""

    def __init__(self) -> None:
        self.cooldown_seconds = 60.0
        self._unhealthy_until = {}
        self._gemini_clients = {}
        self._gemini_client = None
        self._rr_counter = 0
        self._slots = [ModelSlot("fast-offline", "gemini", "gemini-offline-sim", "fast", 1.0)]

    async def _invoke_slot(self, slot: ModelSlot, system: str, user: str) -> tuple[str, int, int]:
        return "Daily Brew cold brew & cups ready to order.", 100, 12


def _make_client(
    *, enabled: bool = True
) -> tuple[TestClient, FakeEmailAuthStore, MockEmailProvider, InMemoryTTLCache]:
    store = FakeEmailAuthStore()
    provider = MockEmailProvider()
    cache = InMemoryTTLCache()
    settings = _test_settings(enabled=enabled)
    app = create_app(
        store=store,
        cache=cache,
        key_shelf=_OfflineTestKeyShelf(),
        email_provider=provider if enabled else None,
        email_settings=settings,
    )
    return TestClient(app), store, provider, cache


def test_smtp_config_validation_and_safe_summary(monkeypatch: pytest.MonkeyPatch) -> None:
    for key in (
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASSWORD",
        "SMTP_FROM_EMAIL",
        "EMAIL_AUTH_ENABLED",
        "OTP_PEPPER",
    ):
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setattr("backend.email_config.load_dotenv", lambda *a, **k: False)
    monkeypatch.setenv("EMAIL_AUTH_ENABLED", "true")
    with pytest.raises(EmailConfigError):
        load_smtp_settings(require_ready=True)

    monkeypatch.setenv("SMTP_HOST", "smtp.gmail.com")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_USER", "owner@example.com")
    monkeypatch.setenv("SMTP_PASSWORD", "abcd efgh ijkl mnop")
    monkeypatch.setenv("OTP_PEPPER", "pepper-xyz")
    settings = load_smtp_settings(require_ready=True)
    assert settings.smtp_password == "abcdefghijklmnop"
    summary = settings.safe_summary()
    assert summary["ready"] is True
    assert "abcdefghijklmnop" not in str(summary)
    assert "pepper-xyz" not in str(summary)


def test_email_normalization_and_otp_hashing() -> None:
    assert normalize_email("  Asha.R@Example.COM ") == "asha.r@example.com"
    with pytest.raises(ValueError):
        normalize_email("bad-email")
    with pytest.raises(ValueError):
        normalize_email("victim@example.com\r\nBcc: attacker@evil.com")

    code = generate_otp_code()
    assert len(code) == 6 and code.isdigit()
    digest = hash_otp("asha@example.com", code, "salt-1", "pepper-1")
    assert code not in digest
    assert verify_otp_hash("asha@example.com", code, "salt-1", digest, "pepper-1") is True
    assert verify_otp_hash("asha@example.com", "000000" if code != "000000" else "111111", "salt-1", digest, "pepper-1") is False


def test_email_otp_registration_login_cookies_and_logout() -> None:
    client, store, provider, cache = _make_client()
    with client:
        # Protected endpoints reject unauthenticated callers.
        assert client.get("/api/v1/auth/me").status_code == 401
        assert client.get("/api/v1/auth/my-orders").status_code == 401

        # Reject malformed emails cleanly without leaking provider info.
        assert client.post("/api/v1/auth/email/send-otp", json={"email": "not-an-email"}).status_code == 400

        # Step 1: Send OTP.
        r_send = client.post(
            "/api/v1/auth/email/send-otp",
            json={"email": "Asha.Coffee@Example.com", "full_name": "Asha R"},
        )
        assert r_send.status_code == 200
        body_send = r_send.json()
        assert body_send["status"] == "sent"
        assert body_send["email"] == "asha.coffee@example.com"
        assert body_send["expires_in_seconds"] == 300
        assert body_send["cooldown_seconds"] == 60

        otp_code = provider.last_otp_by_email["asha.coffee@example.com"]
        assert len(otp_code) == 6
        # Plaintext OTP must never be stored in DB challenges.
        stored_challenge = store.get_latest_email_otp_challenge("asha.coffee@example.com")
        assert stored_challenge is not None
        assert otp_code not in stored_challenge["otp_hash"]

        # Resend cooldown blocks immediate resend.
        r_resend_early = client.post(
            "/api/v1/auth/email/resend-otp",
            json={"email": "asha.coffee@example.com"},
        )
        assert r_resend_early.status_code == 429

        # Wrong OTP fails with 401.
        wrong_code = "000000" if otp_code != "000000" else "999999"
        r_bad = client.post(
            "/api/v1/auth/email/verify-otp",
            json={"email": "asha.coffee@example.com", "code": wrong_code},
        )
        assert r_bad.status_code == 401

        # Correct OTP registers new customer and sets HttpOnly + CSRF cookies.
        r_verify = client.post(
            "/api/v1/auth/email/verify-otp",
            json={
                "email": "asha.coffee@example.com",
                "code": otp_code,
                "full_name": "Asha R",
                "phone": "+919876500011",
            },
        )
        assert r_verify.status_code == 200
        v_data = r_verify.json()
        assert v_data["authenticated"] is True
        assert v_data["is_new_customer"] is True
        assert v_data["customer"]["email"] == "asha.coffee@example.com"
        assert v_data["customer"]["email_verified"] is True
        assert "db_session" in r_verify.cookies
        assert "db_csrf" in r_verify.cookies

        set_cookie_headers = r_verify.headers.get_list("set-cookie")
        session_header = next(h for h in set_cookie_headers if h.startswith("db_session="))
        assert "HttpOnly" in session_header

        # OTP is single-use: replaying it returns 400.
        r_replay = client.post(
            "/api/v1/auth/email/verify-otp",
            json={"email": "asha.coffee@example.com", "code": otp_code},
        )
        assert r_replay.status_code == 400

        # Authenticated endpoints work and return linked orders.
        r_me = client.get("/api/v1/auth/me")
        assert r_me.status_code == 200
        assert r_me.json()["customer"]["email"] == "asha.coffee@example.com"

        r_orders = client.get("/api/v1/auth/my-orders")
        assert r_orders.status_code == 200
        assert len(r_orders.json()["orders"]) == 1
        assert r_orders.json()["orders"][0]["order_id"] == "DB10233"

        # CSRF check on logout.
        assert client.post("/api/v1/auth/logout").status_code == 403
        r_logout = client.post(
            "/api/v1/auth/logout",
            headers={"X-CSRF-Token": v_data["csrf_token"]},
        )
        assert r_logout.status_code == 200
        assert r_logout.json()["authenticated"] is False
        assert client.get("/api/v1/auth/me").status_code == 401

        # Existing customer login after clearing cooldown -> is_new_customer=False, no duplicate row.
        cache._store.clear()
        cache._rate_hits.clear()
        r_send_2 = client.post(
            "/api/v1/auth/email/send-otp",
            json={"email": "asha.coffee@example.com"},
        )
        assert r_send_2.status_code == 200
        otp_2 = provider.last_otp_by_email["asha.coffee@example.com"]
        r_verify_2 = client.post(
            "/api/v1/auth/email/verify-otp",
            json={"email": "asha.coffee@example.com", "code": otp_2},
        )
        assert r_verify_2.status_code == 200
        assert r_verify_2.json()["is_new_customer"] is False
        assert len(store.customers_by_email) == 1


def test_otp_expiry_attempt_lockout_outage_and_disabled_mode() -> None:
    client, store, provider, cache = _make_client()
    with client:
        # 5-minute expiry enforcement (both expires_at and >300s since last_sent_at).
        r_send_exp = client.post("/api/v1/auth/email/send-otp", json={"email": "exp@example.com"})
        assert r_send_exp.status_code == 200
        assert "expires_at" in r_send_exp.json()
        assert r_send_exp.json()["expires_in_seconds"] == 300
        ch = store.get_latest_email_otp_challenge("exp@example.com")
        assert ch is not None
        ch["expires_at"] = datetime.now(timezone.utc) - timedelta(seconds=1)
        otp_exp = provider.last_otp_by_email["exp@example.com"]
        r_exp = client.post("/api/v1/auth/email/verify-otp", json={"email": "exp@example.com", "code": otp_exp})
        assert r_exp.status_code == 400
        assert "expired" in r_exp.json()["detail"].lower()

        # Hard 300s cap even if last_sent_at is >300s ago.
        cache._store.clear()
        cache._rate_hits.clear()
        assert client.post("/api/v1/auth/email/send-otp", json={"email": "exp2@example.com"}).status_code == 200
        ch2 = store.get_latest_email_otp_challenge("exp2@example.com")
        assert ch2 is not None
        ch2["last_sent_at"] = datetime.now(timezone.utc) - timedelta(seconds=301)
        otp_exp2 = provider.last_otp_by_email["exp2@example.com"]
        r_exp2 = client.post("/api/v1/auth/email/verify-otp", json={"email": "exp2@example.com", "code": otp_exp2})
        assert r_exp2.status_code == 400
        assert "expired" in r_exp2.json()["detail"].lower()

        # Max attempts (5) triggers lockout 429 and consumes challenge.
        cache._store.clear()
        cache._rate_hits.clear()
        assert client.post("/api/v1/auth/email/send-otp", json={"email": "lock@example.com"}).status_code == 200
        otp_lock = provider.last_otp_by_email["lock@example.com"]
        wrong = "000000" if otp_lock != "000000" else "999999"
        for _ in range(4):
            assert client.post("/api/v1/auth/email/verify-otp", json={"email": "lock@example.com", "code": wrong}).status_code == 401
        r_lock = client.post("/api/v1/auth/email/verify-otp", json={"email": "lock@example.com", "code": wrong})
        assert r_lock.status_code == 429
        assert store.get_latest_email_otp_challenge("lock@example.com") is None

        # Provider outage returns 503 and consumes orphan challenge.
        cache._store.clear()
        cache._rate_hits.clear()
        provider.outage = True
        r_out = client.post("/api/v1/auth/email/send-otp", json={"email": "out@example.com"})
        assert r_out.status_code == 503
        assert store.get_latest_email_otp_challenge("out@example.com") is None

        # Per-email rate limit enforcement (max 5 sends per 10 min).
        provider.outage = False
        cache._store.clear()
        cache._rate_hits.clear()
        for idx in range(5):
            assert client.post("/api/v1/auth/email/send-otp", json={"email": "rate@example.com"}).status_code == 200
            cache._store.pop("auth:email_cooldown:rate@example.com", None)
        r_rl = client.post("/api/v1/auth/email/send-otp", json={"email": "rate@example.com"})
        assert r_rl.status_code == 429

    # Disabled mode returns 503 cleanly.
    disabled_client, _, _, _ = _make_client(enabled=False)
    with disabled_client:
        assert disabled_client.post("/api/v1/auth/email/send-otp", json={"email": "a@example.com"}).status_code == 503


def test_styled_email_template_and_wrong_details_guidance() -> None:
    msg = _build_otp_message(
        from_email="mailer@example.com",
        from_name="Daily Brew",
        to_email="asha@example.com",
        otp_code="654321",
        full_name="Asha <script>",
    )
    assert "654321" in msg["Subject"]
    html_part = msg.get_body(preferencelist=("html",))
    assert html_part is not None
    html_body = html_part.get_content()
    assert "DAILY" in html_body and "BREW" in html_body
    assert "654321" in html_body
    assert "<script>" not in html_body
    assert "&lt;script&gt;" in html_body

    client, store, provider, cache = _make_client()
    with client:
        # Wrong email detail -> 400 with field="email"
        r_bad_email = client.post("/api/v1/auth/email/send-otp", json={"email": "missing-at.com"})
        assert r_bad_email.status_code == 400
        assert r_bad_email.json()["field"] == "email"

        # Wrong optional full name -> 400 with field="full_name"
        r_bad_name = client.post("/api/v1/auth/email/send-otp", json={"email": "u@example.com", "full_name": "A"})
        assert r_bad_name.status_code == 400
        assert r_bad_name.json()["field"] == "full_name"

        # Wrong optional phone -> 400 with field="phone"
        r_bad_phone = client.post("/api/v1/auth/email/send-otp", json={"email": "u@example.com", "phone": "123"})
        assert r_bad_phone.status_code == 400
        assert r_bad_phone.json()["field"] == "phone"

        # Send valid OTP, check wrong code returns 401 + remaining_attempts, short code returns 400 field="code".
        assert client.post("/api/v1/auth/email/send-otp", json={"email": "u1@example.com"}).status_code == 200
        otp1 = provider.last_otp_by_email["u1@example.com"]
        r_short = client.post("/api/v1/auth/email/verify-otp", json={"email": "u1@example.com", "code": "12"})
        assert r_short.status_code == 400
        assert r_short.json()["field"] == "code"

        wrong = "000000" if otp1 != "000000" else "999999"
        r_wrong = client.post("/api/v1/auth/email/verify-otp", json={"email": "u1@example.com", "code": wrong})
        assert r_wrong.status_code == 401
        assert r_wrong.json()["field"] == "code"
        assert r_wrong.json()["remaining_attempts"] == 4

        # Verify first user with phone +919876500011, then second user attempting same phone gets 409 without losing OTP.
        assert (
            client.post(
                "/api/v1/auth/email/verify-otp",
                json={"email": "u1@example.com", "code": otp1, "phone": "9876500011"},
            ).status_code
            == 200
        )
        assert client.post("/api/v1/auth/email/send-otp", json={"email": "u2@example.com"}).status_code == 200
        otp2 = provider.last_otp_by_email["u2@example.com"]
        r_conflict = client.post(
            "/api/v1/auth/email/verify-otp",
            json={"email": "u2@example.com", "code": otp2, "phone": "+919876500011"},
        )
        assert r_conflict.status_code == 409
        assert r_conflict.json()["field"] == "phone"
        # Retry u2 without conflicting phone using same valid OTP succeeds.
        r_u2_ok = client.post(
            "/api/v1/auth/email/verify-otp",
            json={"email": "u2@example.com", "code": otp2},
        )
        assert r_u2_ok.status_code == 200


def test_frontend_and_repo_contain_no_twilio_references() -> None:
    root = Path(__file__).resolve().parent.parent
    login_jsx = (root / "UI" / "src" / "components" / "CustomerLoginPage.jsx").read_text(encoding="utf-8")
    motion_jsx = (root / "UI" / "src" / "components" / "MotionPrimitives.jsx").read_text(encoding="utf-8")
    assert "/api/v1/auth/email/send-otp" in login_jsx
    assert "/api/v1/auth/email/verify-otp" in login_jsx
    assert "twilio" not in login_jsx.lower()
    assert "type || 'button'" in motion_jsx


def test_split_login_signup_profile_orders_and_chat_history() -> None:
    client, store, provider, cache = _make_client()
    with client:
        # 1. Direct Log In with unregistered email returns 404 + redirect_to="signup" without sending OTP.
        r_unreg = client.post(
            "/api/v1/auth/email/send-otp",
            json={"email": "newuser@example.com", "intent": "login"},
        )
        assert r_unreg.status_code == 404
        assert r_unreg.json()["redirect_to"] == "signup"
        assert len(provider.sent_messages) == 0

        # 2. Sign Up without Full Name is rejected with 400 field="full_name".
        r_missing_name = client.post(
            "/api/v1/auth/email/send-otp",
            json={"email": "newuser@example.com", "intent": "signup"},
        )
        assert r_missing_name.status_code == 400
        assert r_missing_name.json()["field"] == "full_name"

        # 3. Valid Sign Up sends OTP and creates verified customer.
        r_signup = client.post(
            "/api/v1/auth/email/send-otp",
            json={"email": "newuser@example.com", "full_name": "Kiran K", "intent": "signup"},
        )
        assert r_signup.status_code == 200
        otp = provider.last_otp_by_email["newuser@example.com"]
        r_verify = client.post(
            "/api/v1/auth/email/verify-otp",
            json={"email": "newuser@example.com", "code": otp, "full_name": "Kiran K", "intent": "signup"},
        )
        assert r_verify.status_code == 200
        csrf = r_verify.json()["csrf_token"]

        # 4. Duplicate Sign Up redirects back to Log In (409 redirect_to="login").
        r_dup = client.post(
            "/api/v1/auth/email/send-otp",
            json={"email": "newuser@example.com", "full_name": "Kiran K", "intent": "signup"},
        )
        assert r_dup.status_code == 409
        assert r_dup.json()["redirect_to"] == "login"

        # 5. Profile edit updates PostgreSQL record (CSRF + address + pincode checked).
        assert client.post("/api/v1/auth/profile", json={"full_name": "Kiran Rao"}).status_code == 403
        r_bad_pin = client.post(
            "/api/v1/auth/profile",
            headers={"X-CSRF-Token": csrf},
            json={"full_name": "Kiran Rao", "address": "42 Indiranagar, Bengaluru", "pincode": "1234"},
        )
        assert r_bad_pin.status_code == 400
        assert r_bad_pin.json()["field"] == "pincode"

        r_prof = client.post(
            "/api/v1/auth/profile",
            headers={"X-CSRF-Token": csrf},
            json={
                "full_name": "Kiran Rao",
                "phone": "9876500011",
                "address": "42 Indiranagar 100ft Rd, Bengaluru",
                "pincode": "560038",
            },
        )
        assert r_prof.status_code == 200
        assert r_prof.json()["customer"]["full_name"] == "Kiran Rao"
        assert r_prof.json()["customer"]["phone_e164"] == "+919876500011"
        assert r_prof.json()["customer"]["address"] == "42 Indiranagar 100ft Rd, Bengaluru"
        assert r_prof.json()["customer"]["pincode"] == "560038"

        r_me = client.get("/api/v1/auth/me")
        assert r_me.status_code == 200
        assert r_me.json()["customer"]["pincode"] == "560038"
        assert r_me.json()["customer"]["address"] == "42 Indiranagar 100ft Rd, Bengaluru"

        # 5b. Multiple saved addresses book works (add Work address, switch default, delete).
        r_add_work = client.post(
            "/api/v1/auth/addresses",
            headers={"X-CSRF-Token": csrf},
            json={
                "label": "Work",
                "address": "WeWork Galaxy, Residency Rd, Bengaluru",
                "pincode": "560025",
                "is_default": True,
            },
        )
        assert r_add_work.status_code == 200
        work_id = r_add_work.json()["address"]["id"]
        assert len(r_add_work.json()["customer"]["addresses"]) == 2
        assert r_add_work.json()["customer"]["pincode"] == "560025"

        r_del_work = client.delete(f"/api/v1/auth/addresses/{work_id}", headers={"X-CSRF-Token": csrf})
        assert r_del_work.status_code == 200
        assert len(r_del_work.json()["addresses"]) == 1

        # 6. Create storefront order (payment method + note + saved pincode + PICKUP) + edit note within 2 min.
        r_ord = client.post(
            "/api/v1/auth/orders",
            headers={"X-CSRF-Token": csrf},
            json={
                "items": "Daily Brew Classic Cold Brew x1",
                "total": 540,
                "payment_method": "UPI · kiran@okicici",
                "customer_note": "Less ice please",
            },
        )
        assert r_ord.status_code == 200
        assert r_ord.json()["order"]["pincode"] == "560038"
        assert r_ord.json()["order"]["payment_method"] == "UPI · kiran@okicici"
        assert r_ord.json()["order"]["customer_note"] == "Less ice please"
        new_oid = r_ord.json()["order"]["order_id"]

        r_note_ok = client.post(
            f"/api/v1/auth/orders/{new_oid}/note",
            headers={"X-CSRF-Token": csrf},
            json={"customer_note": "Extra strong decoction + ring once"},
        )
        assert r_note_ok.status_code == 200
        assert r_note_ok.json()["order"]["customer_note"] == "Extra strong decoction + ring once"

        r_pickup = client.post(
            "/api/v1/auth/orders",
            headers={"X-CSRF-Token": csrf},
            json={"items": "Daily Brew Velvet Mug x1", "total": 1499, "pincode": "PICKUP"},
        )
        assert r_pickup.status_code == 200
        assert r_pickup.json()["order"]["pincode"] == "PICKUP"
        pickup_oid = r_pickup.json()["order"]["order_id"]

        r_hist = client.get("/api/v1/auth/my-orders")
        assert r_hist.status_code == 200
        assert r_hist.json()["modification_window_seconds"] == 120
        assert r_hist.json()["prep_window_seconds"] == 600
        order_ids = [o["order_id"] for o in r_hist.json()["orders"]]
        assert new_oid in order_ids
        assert "DB10233" in order_ids  # linked via phone 9876500011

        # 6b. After 2 minutes pass, BOTH editing note and cancelling are blocked cleanly (400).
        pickup_order_obj = next(o for o in store.orders if o["order_id"] == pickup_oid)
        pickup_order_obj["created_at"] = (datetime.now(timezone.utc) - timedelta(seconds=125)).isoformat()
        assert (
            client.post(
                f"/api/v1/auth/orders/{pickup_oid}/note",
                headers={"X-CSRF-Token": csrf},
                json={"customer_note": "Too late edit"},
            ).status_code
            == 400
        )
        assert (
            client.post(
                f"/api/v1/auth/orders/{pickup_oid}/cancel",
                headers={"X-CSRF-Token": csrf},
            ).status_code
            == 400
        )

        # 7. Chat + Chat History RAG persistence endpoint works cleanly.
        r_chat = client.post(
            "/api/chat",
            json={"session_id": "user:newuser@example.com", "question": "Where is my order?"},
        )
        assert r_chat.status_code == 200
        assert r_chat.json()["sources_used"]["store_sql"] is True

        r_chat_hist = client.get("/api/chat/history", params={"session_id": "user:newuser@example.com"})
        assert r_chat_hist.status_code == 200
        assert len(r_chat_hist.json()["messages"]) == 2

        # 8. Coffee count & cup queries trigger Store SQL catalog + storefront cup catalog.
        r_coffee = client.post(
            "/api/chat",
            json={"session_id": "user:newuser@example.com", "question": "Tell me about your coffee cups and vessels"},
        )
        assert r_coffee.status_code == 200
        assert r_coffee.json()["sources_used"]["store_sql"] is True

        r_sess = client.get("/api/chat/sessions", params={"prefix": "user:newuser@example.com"})
        assert r_sess.status_code == 200
        assert len(r_sess.json()["sessions"]) == 1

        r_del = client.delete("/api/chat/history", params={"session_id": "user:newuser@example.com"})
        assert r_del.status_code == 200
        assert r_del.json()["deleted"] == 4

        # 9. Cancel packed storefront order succeeds (CSRF checked); non-packed fails 400.
        r_cancel_ok = client.post(
            f"/api/v1/auth/orders/{new_oid}/cancel",
            headers={"X-CSRF-Token": csrf},
        )
        assert r_cancel_ok.status_code == 200
        assert r_cancel_ok.json()["order"]["status"] == "cancelled"
        r_cancel_again = client.post(
            f"/api/v1/auth/orders/{new_oid}/cancel",
            headers={"X-CSRF-Token": csrf},
        )
        assert r_cancel_again.status_code == 400


def _postgres_available() -> bool:
    try:
        with psycopg.connect(get_database_url(), connect_timeout=2):
            return True
    except Exception:
        return False


@pytest.mark.skipif(
    not _postgres_available(),
    reason="Local PostgreSQL database is not reachable on DATABASE_URL.",
)
def test_live_postgres_email_otp_roundtrip() -> None:
    test_email = "pytest-email-otp@dailybrew.test"
    store = PostgresStore()
    try:
        challenge_id = store.create_email_otp_challenge(
            email=test_email,
            otp_salt="pytest-salt",
            otp_hash="pytest-hash-value",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
            max_attempts=5,
        )
        latest = store.get_latest_email_otp_challenge(test_email)
        assert latest is not None and int(latest["id"]) == challenge_id
        assert store.increment_email_otp_attempt(challenge_id) == 1
        store.consume_email_otp_challenge(challenge_id)
        assert store.get_latest_email_otp_challenge(test_email) is None

        customer, _ = store.upsert_verified_email_customer(email=test_email, full_name="Pytest User")
        assert customer["email"] == test_email
        assert customer["email_verified"] is True

        updated = store.update_customer_profile(
            int(customer["id"]),
            email=test_email,
            full_name="Pytest User Updated",
            address="12 MG Road, Bengaluru",
            pincode="560001",
        )
        assert updated["address"] == "12 MG Road, Bengaluru"
        assert updated["pincode"] == "560001"
        assert len(updated["addresses"]) >= 1

        second_addr = store.add_customer_address(
            int(customer["id"]),
            label="Studio",
            address="88 Church Street, Bengaluru",
            pincode="560002",
            is_default=False,
        )
        assert second_addr["label"] == "Studio"
        all_addrs = store.get_customer_addresses(int(customer["id"]))
        assert len(all_addrs) == 2

        pg_oid = "DB99901"
        created_ord = store.create_customer_order(
            order_id=pg_oid,
            customer_email=test_email,
            customer_phone="9876500099",
            customer_name="Pytest User Updated",
            items="Daily Brew Cold Brew x1",
            total=540,
            pincode="560001",
            customer_note="Initial note",
            payment_method="UPI · pytest@okicici",
            delivery_address="12 MG Road, Bengaluru",
        )
        assert created_ord["payment_method"] == "UPI · pytest@okicici"
        edited_ord = store.update_customer_order_note(
            order_id=pg_oid,
            email=test_email,
            customer_note="Updated within 2 min",
        )
        assert edited_ord["customer_note"] == "Updated within 2 min"

        shipped_ord = store.ship_customer_order(order_id=pg_oid, email=test_email)
        assert shipped_ord["status"] == "shipped"
        assert shipped_ord["awb"]

        delivered_ord = store.deliver_customer_order(order_id=pg_oid, email=test_email)
        assert delivered_ord["status"] == "delivered"

        returned_ord = store.return_customer_order(
            order_id=pg_oid, email=test_email, reason="Seal damage test"
        )
        assert returned_ord["status"] == "returned"
        assert returned_ord["return_reason"] == "Seal damage test"

        note_row = store.create_notification(
            test_email,
            title="Live PG Test Notice",
            message="Order returned cleanly.",
            category="return",
            order_id=pg_oid,
        )
        assert note_row["order_id"] == pg_oid
        note_list = store.list_notifications(test_email)
        assert note_list["unread_count"] >= 1

        sub_row = store.set_newsletter_subscription(int(customer["id"]), test_email, subscribed=True)
        assert sub_row["is_subscribed"] is True
        assert store.is_email_subscribed(test_email) is True
        unsub_row = store.set_newsletter_subscription(int(customer["id"]), test_email, subscribed=False)
        assert unsub_row["is_subscribed"] is False

        store.create_auth_session(
            session_token_hash="pytest-sess-hash",
            customer_id=int(customer["id"]),
            csrf_token="pytest-csrf",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        )
        sess = store.get_auth_session("pytest-sess-hash")
        assert sess is not None and sess["email"] == test_email
        assert sess["address"] == "12 MG Road, Bengaluru"
        assert sess["pincode"] == "560001"
        store.revoke_auth_session("pytest-sess-hash")
        assert store.get_auth_session("pytest-sess-hash") is None

        with store.pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM user_notifications WHERE customer_email = %s", (test_email,))
                cur.execute("DELETE FROM newsletter_subscriptions WHERE email = %s", (test_email,))
                cur.execute("DELETE FROM orders WHERE order_id = %s", (pg_oid,))
                cur.execute("DELETE FROM customer_addresses WHERE customer_id = %s", (int(customer["id"]),))
                cur.execute("DELETE FROM auth_sessions WHERE session_token_hash = %s", ("pytest-sess-hash",))
                cur.execute("DELETE FROM email_otp_challenges WHERE email = %s", (test_email,))
                cur.execute("DELETE FROM customers WHERE email = %s", (test_email,))
            conn.commit()
    finally:
        store.close()


def _authenticate_test_client(client: TestClient, provider: MockEmailProvider, email: str) -> str:
    r_send = client.post(
        "/api/v1/auth/email/send-otp",
        json={"email": email, "mode": "signup", "full_name": "Kiran Brew"},
    )
    assert r_send.status_code == 200
    code = provider.last_otp_by_email[email]
    r_verify = client.post(
        "/api/v1/auth/email/verify-otp",
        json={"email": email, "code": code, "full_name": "Kiran Brew"},
    )
    assert r_verify.status_code == 200
    return r_verify.json()["csrf_token"]


def test_order_lifecycle_ship_deliver_return_and_notifications() -> None:
    raw_client, _store, provider, _cache = _make_client()
    with raw_client as client:
        csrf = _authenticate_test_client(client, provider, "kiran@example.com")

        # Place order
        r_place = client.post(
            "/api/v1/auth/orders",
            headers={"X-CSRF-Token": csrf},
            json={
                "items": "Daily Brew Kofee Cup x1",
                "total": 499,
                "pincode": "560001",
                "delivery_address": "100 Indiranagar, Bengaluru",
                "payment_method": "UPI · kiran@okhdfc",
            },
        )
        assert r_place.status_code == 200
        order_id = r_place.json()["order"]["order_id"]

        # Cannot deliver or return before shipped/delivered
        r_early_deliver = client.post(f"/api/v1/auth/orders/{order_id}/deliver", headers={"X-CSRF-Token": csrf})
        assert r_early_deliver.status_code == 400
        r_early_return = client.post(
            f"/api/v1/auth/orders/{order_id}/return",
            headers={"X-CSRF-Token": csrf},
            json={"reason": "Too early"},
        )
        assert r_early_return.status_code == 400

        # Ship -> Deliver -> Return
        r_ship = client.post(f"/api/v1/auth/orders/{order_id}/ship", headers={"X-CSRF-Token": csrf})
        assert r_ship.status_code == 200
        assert r_ship.json()["shipped"] is True
        assert r_ship.json()["order"]["status"] == "shipped"
        assert r_ship.json()["order"]["awb"].startswith("DLV")

        r_deliver = client.post(f"/api/v1/auth/orders/{order_id}/deliver", headers={"X-CSRF-Token": csrf})
        assert r_deliver.status_code == 200
        assert r_deliver.json()["delivered"] is True
        assert r_deliver.json()["order"]["status"] == "delivered"

        r_return = client.post(
            f"/api/v1/auth/orders/{order_id}/return",
            headers={"X-CSRF-Token": csrf},
            json={"reason": "Damaged package"},
        )
        assert r_return.status_code == 200
        assert r_return.json()["returned"] is True
        assert r_return.json()["order"]["status"] == "returned"
        assert r_return.json()["order"]["return_reason"] == "Damaged package"

        # Notifications recorded with timestamps for each step
        r_notifs = client.get("/api/v1/auth/notifications")
        assert r_notifs.status_code == 200
        notif_data = r_notifs.json()
        assert notif_data["unread_count"] == 4
        categories = [n["category"] for n in notif_data["notifications"]]
        assert "return" in categories and "delivery" in categories and "shipping" in categories and "order" in categories
        assert all(n["created_at"] for n in notif_data["notifications"])

        r_read_all = client.post("/api/v1/auth/notifications/read-all", headers={"X-CSRF-Token": csrf})
        assert r_read_all.status_code == 200
        r_notifs_after = client.get("/api/v1/auth/notifications")
        assert r_notifs_after.json()["unread_count"] == 0


def test_newsletter_subscription_email_match_guard_and_showcase_template() -> None:
    # Template builder directly renders Daily Brew items, specialties, prices, and inline images
    msg = _build_newsletter_showcase_message(
        from_email="mailer@example.com",
        from_name="Daily Brew",
        to_email="kiran@example.com",
        full_name="Kiran Brew",
    )
    html_part = msg.get_body(preferencelist=("html",))
    assert html_part is not None
    html_body = html_part.get_content()
    assert "Daily Brew Kofee Smoke Cup" in html_body
    assert "₹540" in html_body
    assert "18-hour cold extraction" in html_body
    assert "Content-ID:" in msg.as_string()

    raw_client, _store, provider, _cache = _make_client()
    with raw_client as client:
        # Unauthenticated subscribe is rejected
        r_unauth = client.post("/api/v1/auth/newsletter/subscribe", json={"email": "kiran@example.com"})
        assert r_unauth.status_code == 401
        assert len(provider.sent_newsletters) == 0

        csrf = _authenticate_test_client(client, provider, "kiran@example.com")

        # Mismatched email MUST fail with 403 and send zero emails
        r_mismatch = client.post(
            "/api/v1/auth/newsletter/subscribe",
            headers={"X-CSRF-Token": csrf},
            json={"email": "someone.else@example.com"},
        )
        assert r_mismatch.status_code == 403
        assert len(provider.sent_newsletters) == 0

        # Matching logged-in email sends catalog email and marks customer is_subscribed=True
        r_sub = client.post(
            "/api/v1/auth/newsletter/subscribe",
            headers={"X-CSRF-Token": csrf},
            json={"email": "kiran@example.com"},
        )
        assert r_sub.status_code == 200
        assert r_sub.json()["subscribed"] is True
        assert r_sub.json()["email"] == "kiran@example.com"
        assert len(provider.sent_newsletters) == 1
        assert provider.sent_newsletters[0]["to_email"] == "kiran@example.com"

        # Unsubscribe clears flag and logs notification
        r_unsub = client.post("/api/v1/auth/newsletter/unsubscribe", headers={"X-CSRF-Token": csrf})
        assert r_unsub.status_code == 200
        assert r_unsub.json()["subscribed"] is False
        r_me = client.get("/api/v1/auth/me")
        assert r_me.json()["customer"]["is_subscribed"] is False
