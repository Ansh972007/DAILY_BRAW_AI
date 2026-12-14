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
    _build_otp_message,
    generate_otp_code,
    hash_otp,
    normalize_email,
    verify_otp_hash,
)
from backend.key_shelf import KeyShelf
from backend.order_service import classify_search_query


class FakeEmailAuthStore:
    """In-memory double of PostgresStore auth + order methods for isolated API tests."""

    def __init__(self) -> None:
        self.customers_by_email: dict[str, dict] = {}
        self.challenges: dict[int, dict] = {}
        self.sessions: dict[str, dict] = {}
        self._next_customer_id = 1
        self._next_challenge_id = 1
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
            return dict(customer), True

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
        return dict(existing), False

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
            "email_verified": customer["email_verified"],
        }

    def revoke_auth_session(self, session_token_hash: str) -> None:
        if session_token_hash in self.sessions:
            self.sessions[session_token_hash]["revoked_at"] = datetime.now(timezone.utc)

    def get_customer_by_email(self, email: str) -> dict | None:
        return dict(self.customers_by_email[email]) if email in self.customers_by_email else None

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
        return dict(cust)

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
            "late_shipment_flag": False,
        }
        self.orders.insert(0, order)
        return order

    def cancel_customer_order(self, *, order_id: str, email: str, phone_e164: str | None = None) -> dict:
        target = next((o for o in self.orders if o["order_id"] == order_id), None)
        if target is None:
            raise KeyError(f"Order {order_id} was not found on your account.")
        if target["status"] != "packed":
            raise ValueError(f"Order {order_id} is '{target['status']}' and cannot be cancelled.")
        target["status"] = "cancelled"
        return dict(target)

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
        key_shelf=KeyShelf(),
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

        # 6. Create storefront order (uses saved pincode when omitted, preserves PICKUP) + fetch Order History.
        r_ord = client.post(
            "/api/v1/auth/orders",
            headers={"X-CSRF-Token": csrf},
            json={"items": "Daily Brew Classic Cold Brew x1", "total": 540},
        )
        assert r_ord.status_code == 200
        assert r_ord.json()["order"]["pincode"] == "560038"
        new_oid = r_ord.json()["order"]["order_id"]

        r_pickup = client.post(
            "/api/v1/auth/orders",
            headers={"X-CSRF-Token": csrf},
            json={"items": "Daily Brew Velvet Mug x1", "total": 1499, "pincode": "PICKUP"},
        )
        assert r_pickup.status_code == 200
        assert r_pickup.json()["order"]["pincode"] == "PICKUP"

        r_hist = client.get("/api/v1/auth/my-orders")
        assert r_hist.status_code == 200
        order_ids = [o["order_id"] for o in r_hist.json()["orders"]]
        assert new_oid in order_ids
        assert "DB10233" in order_ids  # linked via phone 9876500011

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
                cur.execute("DELETE FROM auth_sessions WHERE session_token_hash = %s", ("pytest-sess-hash",))
                cur.execute("DELETE FROM email_otp_challenges WHERE email = %s", (test_email,))
                cur.execute("DELETE FROM customers WHERE email = %s", (test_email,))
            conn.commit()
    finally:
        store.close()
