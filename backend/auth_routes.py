"""FastAPI routes for SMTP Email OTP authentication, HttpOnly sessions, and CSRF protection."""

from __future__ import annotations

import hashlib
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from backend.db import PhoneConflictError
from backend.email_service import (
    OTP_EXPIRY_SECONDS,
    EmailDeliveryOutageError,
    InvalidEmailError,
    generate_otp_code,
    generate_otp_salt,
    hash_otp,
    normalize_email,
    validate_otp_format,
    verify_otp_hash,
)

SESSION_COOKIE_NAME = "db_session"
CSRF_COOKIE_NAME = "db_csrf"
RESEND_COOLDOWN_SECONDS = 60
MAX_OTP_ATTEMPTS = 5
E164_PHONE_RE = re.compile(r"^\+[1-9]\d{6,14}$")


class EmailSendOtpRequest(BaseModel):
    """Input for sending or resending an email OTP."""

    email: str = Field(default="", max_length=254)
    full_name: str = Field(default="", max_length=80)
    phone: str = Field(default="", max_length=24)
    address: str = Field(default="", max_length=240)
    pincode: str = Field(default="", max_length=12)
    intent: Literal["login", "signup", "auto"] = Field(default="auto")


class EmailVerifyOtpRequest(BaseModel):
    """Input for verifying a 6-digit email OTP."""

    email: str = Field(default="", max_length=254)
    code: str = Field(default="", max_length=16)
    full_name: str = Field(default="", max_length=80)
    phone: str = Field(default="", max_length=24)
    address: str = Field(default="", max_length=240)
    pincode: str = Field(default="", max_length=12)
    intent: Literal["login", "signup", "auto"] = Field(default="auto")


class ProfileUpdateRequest(BaseModel):
    """Authenticated customer profile update payload."""

    full_name: str = Field(default="", max_length=80)
    phone: str = Field(default="", max_length=24)
    address: str = Field(default="", max_length=240)
    pincode: str = Field(default="", max_length=12)


class CustomerOrderCreateRequest(BaseModel):
    """Storefront checkout payload persisted for the authenticated customer."""

    items: str = Field(min_length=2, max_length=2000)
    total: int = Field(ge=1, le=500000)
    pincode: str = Field(default="", max_length=12)
    delivery_address: str = Field(default="", max_length=240)
    payment_method: str = Field(default="Cash on Delivery", max_length=80)
    customer_note: str = Field(default="", max_length=300)


class OrderNoteUpdateRequest(BaseModel):
    """Customer order additional note update payload (allowed within 2 minutes)."""

    customer_note: str = Field(default="", max_length=300)


class CustomerAddressRequest(BaseModel):
    """Add a new saved delivery address to a customer's address book."""

    label: str = Field(default="Home", max_length=40)
    address: str = Field(default="", max_length=240)
    pincode: str = Field(default="", max_length=12)
    is_default: bool = Field(default=True)


class OrderReturnRequest(BaseModel):
    """Return initiation payload for a delivered order."""

    reason: str = Field(default="Customer requested return", max_length=240)


class NewsletterSubscribeRequest(BaseModel):
    """Landing page newsletter subscription request."""

    email: str = Field(default="", max_length=254)


def _error_json(
    status_code: int,
    detail: str,
    *,
    field: str | None = None,
    extra: dict[str, Any] | None = None,
) -> JSONResponse:
    body: dict[str, Any] = {"detail": detail}
    if field:
        body["field"] = field
    if extra:
        body.update(extra)
    return JSONResponse(status_code=status_code, content=body)


def _normalize_optional_name(raw_name: str) -> str:
    cleaned = " ".join((raw_name or "").strip().split())
    if not cleaned:
        return ""
    if len(cleaned) < 2:
        raise ValueError("Full name should be at least 2 characters (or leave it blank).")
    if not any(ch.isalpha() for ch in cleaned):
        raise ValueError("Full name must contain letters.")
    return cleaned


def _normalize_optional_phone(raw_phone: str) -> str | None:
    cleaned = re.sub(r"[\s().-]", "", (raw_phone or "").strip())
    if not cleaned:
        return None
    if cleaned.startswith("+"):
        if not E164_PHONE_RE.match(cleaned):
            raise ValueError(
                "Optional phone number must be valid E.164 format (e.g. +919876500011) or 10 digits."
            )
        return cleaned
    if cleaned.isdigit() and len(cleaned) == 10:
        return f"+91{cleaned}"
    raise ValueError(
        "Optional phone number must be 10 digits (e.g. 9876500011) or E.164 (e.g. +919876500011)."
    )


def _normalize_optional_address(raw_address: str) -> str:
    cleaned = " ".join((raw_address or "").strip().split())
    if not cleaned:
        return ""
    if len(cleaned) < 6:
        raise ValueError("Delivery address should be at least 6 characters (or leave it blank).")
    return cleaned


def _normalize_optional_pincode(raw_pincode: str) -> str:
    cleaned = re.sub(r"\s+", "", (raw_pincode or "").strip())
    if not cleaned:
        return ""
    if not re.fullmatch(r"\d{6}", cleaned):
        raise ValueError("PIN code must be exactly 6 numeric digits (e.g. 560001).")
    return cleaned


def _normalize_payment_method(raw_method: str) -> str:
    cleaned = " ".join((raw_method or "").strip().split())
    if not cleaned:
        return "Cash on Delivery"
    # Mask any accidental long digit sequence (never persist raw card numbers).
    masked = re.sub(r"\d{12,19}", lambda m: f"•••• {m.group(0)[-4:]}", cleaned)
    return masked[:80]


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").strip()
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _cookie_secure_flag() -> bool:
    return os.getenv("SESSION_COOKIE_SECURE", "false").strip().lower() in {"1", "true", "yes"}


def _session_ttl_seconds() -> int:
    try:
        return max(300, int(os.getenv("SESSION_TTL_SECONDS", "604800")))
    except ValueError:
        return 604800


def _to_utc(dt_value: datetime | str) -> datetime:
    parsed = datetime.fromisoformat(dt_value) if isinstance(dt_value, str) else dt_value
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _require_email_provider(request: Request):
    provider = getattr(request.app.state, "email_provider", None)
    if provider is None:
        raise HTTPException(
            status_code=503,
            detail="Email authentication is disabled or SMTP credentials are not configured.",
        )
    return provider


def _get_active_session(request: Request) -> dict[str, Any]:
    raw_token = request.cookies.get(SESSION_COOKIE_NAME, "").strip()
    if not raw_token:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    session = request.app.state.store.get_auth_session(_hash_token(raw_token))
    if session is None:
        raise HTTPException(status_code=401, detail="Session expired or revoked.")
    return session


async def _enforce_rate_limit(
    request: Request, key: str, limit: int, window_seconds: int, msg: str
) -> None:
    allowed = await request.app.state.cache.check_rate_limit(
        key, limit=limit, window_seconds=window_seconds
    )
    if not allowed:
        raise HTTPException(status_code=429, detail=msg)


def build_auth_router() -> APIRouter:
    router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

    async def _send_email_otp_flow(
        payload: EmailSendOtpRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        ip = _client_ip(request)
        await _enforce_rate_limit(
            request,
            f"auth:email:send:ip:{ip}",
            limit=10,
            window_seconds=60,
            msg="Too many OTP requests from this IP. Please wait a minute.",
        )
        provider = _require_email_provider(request)
        try:
            email = normalize_email(payload.email)
        except InvalidEmailError as exc:
            return _error_json(400, str(exc), field="email")

        try:
            clean_name = _normalize_optional_name(payload.full_name)
        except ValueError as exc:
            return _error_json(400, str(exc), field="full_name")

        try:
            _normalize_optional_phone(payload.phone)
        except ValueError as exc:
            return _error_json(400, str(exc), field="phone")

        existing_customer = (
            request.app.state.store.get_customer_by_email(email)
            if hasattr(request.app.state.store, "get_customer_by_email")
            else None
        )
        if payload.intent == "login" and existing_customer is None:
            return _error_json(
                404,
                f"No Daily Brew account found for {email}. Please Sign Up first — redirecting you to registration.",
                field="email",
                extra={"code": "account_not_found", "redirect_to": "signup"},
            )
        if payload.intent == "signup":
            if existing_customer is not None:
                return _error_json(
                    409,
                    f"An account for {email} is already registered. Switching you to Log In.",
                    field="email",
                    extra={"code": "account_exists", "redirect_to": "login"},
                )
            if not clean_name:
                return _error_json(
                    400,
                    "Please enter your full name to create your Daily Brew account.",
                    field="full_name",
                )

        await _enforce_rate_limit(
            request,
            f"auth:email:send:addr:{email}",
            limit=5,
            window_seconds=600,
            msg="Too many OTP requests for this email address. Try again later.",
        )

        cooldown_key = f"auth:email_cooldown:{email}"
        if await request.app.state.cache.get_json(cooldown_key) is not None:
            return _error_json(
                429,
                f"Please wait {RESEND_COOLDOWN_SECONDS} seconds before requesting another code.",
                field="cooldown",
            )

        otp_code = generate_otp_code()
        otp_salt = generate_otp_salt()
        pepper = request.app.state.email_settings.otp_pepper
        otp_hash = hash_otp(email, otp_code, otp_salt, pepper)
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=OTP_EXPIRY_SECONDS)

        challenge_id = request.app.state.store.create_email_otp_challenge(
            email=email,
            otp_salt=otp_salt,
            otp_hash=otp_hash,
            expires_at=expires_at,
            max_attempts=MAX_OTP_ATTEMPTS,
        )

        try:
            await provider.send_otp_email(email, otp_code, full_name=clean_name)
        except EmailDeliveryOutageError as exc:
            request.app.state.store.consume_email_otp_challenge(challenge_id)
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        await request.app.state.cache.set_json(
            cooldown_key, {"sent": True}, ttl_seconds=RESEND_COOLDOWN_SECONDS
        )
        return {
            "status": "sent",
            "email": email,
            "expires_in_seconds": OTP_EXPIRY_SECONDS,
            "expires_at": expires_at.isoformat(),
            "cooldown_seconds": RESEND_COOLDOWN_SECONDS,
        }

    @router.post("/email/send-otp", response_model=None)
    async def email_send_otp(
        payload: EmailSendOtpRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        return await _send_email_otp_flow(payload, request)

    @router.post("/email/resend-otp", response_model=None)
    async def email_resend_otp(
        payload: EmailSendOtpRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        return await _send_email_otp_flow(payload, request)

    @router.post("/email/verify-otp", response_model=None)
    async def email_verify_otp(
        payload: EmailVerifyOtpRequest, request: Request, response: Response
    ) -> dict[str, Any] | JSONResponse:
        ip = _client_ip(request)
        await _enforce_rate_limit(
            request,
            f"auth:email:verify:ip:{ip}",
            limit=15,
            window_seconds=60,
            msg="Too many verification attempts from this IP. Please wait a minute.",
        )
        _require_email_provider(request)
        try:
            email = normalize_email(payload.email)
        except InvalidEmailError as exc:
            return _error_json(400, str(exc), field="email")

        try:
            code = validate_otp_format(payload.code)
        except ValueError as exc:
            return _error_json(400, str(exc), field="code")

        try:
            clean_name = _normalize_optional_name(payload.full_name)
        except ValueError as exc:
            return _error_json(400, str(exc), field="full_name")

        try:
            clean_phone = _normalize_optional_phone(payload.phone)
        except ValueError as exc:
            return _error_json(400, str(exc), field="phone")

        try:
            clean_address = _normalize_optional_address(payload.address)
        except ValueError as exc:
            return _error_json(400, str(exc), field="address")

        try:
            clean_pincode = _normalize_optional_pincode(payload.pincode)
        except ValueError as exc:
            return _error_json(400, str(exc), field="pincode")

        await _enforce_rate_limit(
            request,
            f"auth:email:verify:addr:{email}",
            limit=10,
            window_seconds=600,
            msg="Too many verification attempts for this email. Request a new code.",
        )

        challenge = request.app.state.store.get_latest_email_otp_challenge(email)
        if challenge is None:
            return _error_json(
                400,
                "No active verification code found for this email. Please send a new code.",
                field="code",
            )

        now = datetime.now(timezone.utc)
        sent_at = _to_utc(challenge["last_sent_at"])
        if _to_utc(challenge["expires_at"]) <= now or (now - sent_at).total_seconds() > OTP_EXPIRY_SECONDS:
            request.app.state.store.consume_email_otp_challenge(int(challenge["id"]))
            return _error_json(
                400,
                "Verification code expired (5-minute limit). Click Resend Email OTP for a new code.",
                field="code",
            )

        if int(challenge["attempts"]) >= int(challenge["max_attempts"]):
            request.app.state.store.consume_email_otp_challenge(int(challenge["id"]))
            return _error_json(
                429,
                "Maximum verification attempts reached. Please request a fresh code.",
                field="code",
            )

        pepper = request.app.state.email_settings.otp_pepper
        is_valid = verify_otp_hash(
            email, code, challenge["otp_salt"], challenge["otp_hash"], pepper
        )
        if not is_valid:
            attempts = request.app.state.store.increment_email_otp_attempt(int(challenge["id"]))
            max_attempts = int(challenge["max_attempts"])
            remaining = max(0, max_attempts - attempts)
            if attempts >= max_attempts:
                request.app.state.store.consume_email_otp_challenge(int(challenge["id"]))
                return _error_json(
                    429,
                    "Maximum verification attempts reached. Please request a fresh 6-digit code.",
                    field="code",
                    extra={"remaining_attempts": 0},
                )
            return _error_json(
                401,
                f"Incorrect 6-digit code. You have {remaining} attempt{'s' if remaining != 1 else ''} remaining.",
                field="code",
                extra={"remaining_attempts": remaining},
            )

        try:
            customer, is_new = request.app.state.store.upsert_verified_email_customer(
                email=email,
                full_name=clean_name,
                phone_e164=clean_phone,
                address=clean_address,
                pincode=clean_pincode,
            )
        except PhoneConflictError as exc:
            return _error_json(409, str(exc), field="phone")

        request.app.state.store.consume_email_otp_challenge(int(challenge["id"]))

        raw_session = secrets.token_urlsafe(32)
        csrf_token = secrets.token_urlsafe(24)
        ttl_s = _session_ttl_seconds()
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=ttl_s)

        request.app.state.store.create_auth_session(
            session_token_hash=_hash_token(raw_session),
            customer_id=int(customer["id"]),
            csrf_token=csrf_token,
            expires_at=expires_at,
        )
        await request.app.state.cache.delete(f"auth:email_cooldown:{email}")

        secure_cookie = _cookie_secure_flag()
        response.set_cookie(
            key=SESSION_COOKIE_NAME,
            value=raw_session,
            httponly=True,
            samesite="lax",
            secure=secure_cookie,
            max_age=ttl_s,
            path="/",
        )
        response.set_cookie(
            key=CSRF_COOKIE_NAME,
            value=csrf_token,
            httponly=False,
            samesite="lax",
            secure=secure_cookie,
            max_age=ttl_s,
            path="/",
        )
        return {
            "authenticated": True,
            "is_new_customer": is_new,
            "customer": customer,
            "csrf_token": csrf_token,
        }

    @router.get("/me")
    async def auth_me(request: Request) -> dict[str, Any]:
        session = _get_active_session(request)
        return {
            "authenticated": True,
            "customer": {
                "id": session["customer_id"],
                "email": session["email"],
                "full_name": session["full_name"],
                "phone_e164": session["phone_e164"],
                "address": session.get("address", ""),
                "pincode": session.get("pincode", ""),
                "addresses": session.get("addresses", []),
                "is_subscribed": bool(session.get("is_subscribed", False)),
                "email_verified": session["email_verified"],
                "email_verified_at": session.get("email_verified_at"),
                "created_at": session.get("created_at"),
            },
            "csrf_token": session["csrf_token"],
        }

    @router.post("/profile", response_model=None)
    async def auth_update_profile(
        payload: ProfileUpdateRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            clean_name = _normalize_optional_name(payload.full_name)
        except ValueError as exc:
            return _error_json(400, str(exc), field="full_name")
        if not clean_name:
            return _error_json(400, "Full name cannot be empty.", field="full_name")

        try:
            clean_phone = _normalize_optional_phone(payload.phone)
        except ValueError as exc:
            return _error_json(400, str(exc), field="phone")

        try:
            clean_address = _normalize_optional_address(payload.address)
        except ValueError as exc:
            return _error_json(400, str(exc), field="address")

        try:
            clean_pincode = _normalize_optional_pincode(payload.pincode)
        except ValueError as exc:
            return _error_json(400, str(exc), field="pincode")

        try:
            updated = request.app.state.store.update_customer_profile(
                int(session["customer_id"]),
                email=session["email"],
                full_name=clean_name,
                phone_e164=clean_phone,
                address=clean_address,
                pincode=clean_pincode,
            )
        except PhoneConflictError as exc:
            return _error_json(409, str(exc), field="phone")

        return {"updated": True, "customer": updated}

    @router.get("/my-orders")
    async def auth_my_orders(request: Request) -> dict[str, Any]:
        session = _get_active_session(request)
        store = request.app.state.store
        server_now = datetime.now(timezone.utc).isoformat()
        if hasattr(store, "get_orders_for_customer"):
            orders = store.get_orders_for_customer(
                email=session["email"],
                phone_e164=session.get("phone_e164"),
            )
            return {
                "email": session["email"],
                "orders": orders,
                "server_time": server_now,
                "modification_window_seconds": 120,
                "prep_window_seconds": 600,
            }

        phone = (session.get("phone_e164") or "").strip()
        if not phone:
            return {
                "email": session["email"],
                "orders": [],
                "server_time": server_now,
                "modification_window_seconds": 120,
                "prep_window_seconds": 600,
            }
        lookup_phone = phone[3:] if phone.startswith("+91") else phone
        result = store.search_orders(lookup_phone)
        return {
            "email": session["email"],
            "orders": result.get("orders", []),
            "server_time": server_now,
            "modification_window_seconds": 120,
            "prep_window_seconds": 600,
        }

    @router.post("/orders", response_model=None)
    async def auth_create_order(
        payload: CustomerOrderCreateRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        raw_phone = (session.get("phone_e164") or "").strip()
        digits = "".join(ch for ch in raw_phone if ch.isdigit())
        short_phone = digits[-10:] if len(digits) >= 10 else "0000000000"
        raw_pin = (payload.pincode or "").strip().upper()
        if raw_pin == "PICKUP":
            clean_pincode = "PICKUP"
        else:
            clean_pincode = (
                "".join(ch for ch in payload.pincode if ch.isdigit())[:6]
                or (session.get("pincode") or "").strip()
                or "560001"
            )
        clean_note = " ".join((payload.customer_note or "").strip().split())[:300]
        clean_payment = _normalize_payment_method(payload.payment_method)
        clean_addr = (
            " ".join((payload.delivery_address or "").strip().split())[:240]
            or (session.get("address") or "").strip()
        )
        order_id = f"DB{12000 + secrets.randbelow(87000)}"
        created = request.app.state.store.create_customer_order(
            order_id=order_id,
            customer_email=session["email"],
            customer_phone=short_phone,
            customer_name=session["full_name"] or session["email"].split("@")[0],
            items=payload.items.strip(),
            total=payload.total,
            pincode=clean_pincode,
            customer_note=clean_note,
            payment_method=clean_payment,
            delivery_address=clean_addr if clean_pincode != "PICKUP" else "Daily Brew Café Roastery Pickup",
        )
        request.app.state.store.create_notification(
            session["email"],
            title=f"Order {order_id} Placed",
            message=f"Your order ({payload.items.strip()[:80]}) · ₹{payload.total:,} via {clean_payment} is now packed.",
            category="order",
            order_id=order_id,
        )
        return {"created": True, "order": created}

    @router.post("/orders/{order_id}/note", response_model=None)
    async def auth_update_order_note(
        order_id: str, payload: OrderNoteUpdateRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        clean_note = " ".join((payload.customer_note or "").strip().split())[:300]
        try:
            updated = request.app.state.store.update_customer_order_note(
                order_id=order_id,
                email=session["email"],
                phone_e164=session.get("phone_e164"),
                customer_note=clean_note,
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        except ValueError as exc:
            return _error_json(400, str(exc), field="customer_note")

        request.app.state.store.create_notification(
            session["email"],
            title=f"Order {updated['order_id']} Note Updated",
            message=f"Saved custom instructions: \"{clean_note or 'Cleared'}\".",
            category="order",
            order_id=updated["order_id"],
        )
        return {"updated": True, "order": updated}

    @router.post("/orders/{order_id}/cancel", response_model=None)
    async def auth_cancel_order(
        order_id: str, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            updated = request.app.state.store.cancel_customer_order(
                order_id=order_id,
                email=session["email"],
                phone_e164=session.get("phone_e164"),
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        except ValueError as exc:
            return _error_json(400, str(exc))

        await request.app.state.cache.delete(f"orders:search:{updated['order_id'].lower()}")
        request.app.state.store.create_notification(
            session["email"],
            title=f"Order {updated['order_id']} Cancelled",
            message="Cancelled within the 2-minute window. Any prepaid amount refunds in 5–7 business days.",
            category="order",
            order_id=updated["order_id"],
        )
        return {"cancelled": True, "order": updated}

    @router.post("/orders/{order_id}/ship", response_model=None)
    async def auth_ship_order(order_id: str, request: Request) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            updated = request.app.state.store.ship_customer_order(
                order_id=order_id,
                email=session["email"],
                phone_e164=session.get("phone_e164"),
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        except ValueError as exc:
            return _error_json(400, str(exc))

        await request.app.state.cache.delete(f"orders:search:{updated['order_id'].lower()}")
        request.app.state.store.create_notification(
            session["email"],
            title=f"Order {updated['order_id']} Shipped",
            message=f"Dispatched via {updated['courier']} (AWB {updated['awb']}).",
            category="shipping",
            order_id=updated["order_id"],
        )
        return {"shipped": True, "order": updated}

    @router.post("/orders/{order_id}/deliver", response_model=None)
    async def auth_deliver_order(order_id: str, request: Request) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            updated = request.app.state.store.deliver_customer_order(
                order_id=order_id,
                email=session["email"],
                phone_e164=session.get("phone_e164"),
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        except ValueError as exc:
            return _error_json(400, str(exc))

        await request.app.state.cache.delete(f"orders:search:{updated['order_id'].lower()}")
        request.app.state.store.create_notification(
            session["email"],
            title=f"Order {updated['order_id']} Delivered",
            message=f"Delivered cleanly to PIN {updated['pincode']}. Enjoy your Daily Brew!",
            category="delivery",
            order_id=updated["order_id"],
        )
        return {"delivered": True, "order": updated}

    @router.post("/orders/{order_id}/return", response_model=None)
    async def auth_return_order(
        order_id: str, payload: OrderReturnRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        clean_reason = " ".join((payload.reason or "").strip().split())[:240]
        try:
            updated = request.app.state.store.return_customer_order(
                order_id=order_id,
                email=session["email"],
                phone_e164=session.get("phone_e164"),
                reason=clean_reason,
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        except ValueError as exc:
            return _error_json(400, str(exc))

        await request.app.state.cache.delete(f"orders:search:{updated['order_id'].lower()}")
        request.app.state.store.create_notification(
            session["email"],
            title=f"Return Requested for {updated['order_id']}",
            message=f"Return logged ({updated['return_reason']}). Refund processes within 5–7 business days.",
            category="return",
            order_id=updated["order_id"],
        )
        return {"returned": True, "order": updated}

    @router.get("/notifications")
    async def auth_list_notifications(request: Request) -> dict[str, Any]:
        session = _get_active_session(request)
        return request.app.state.store.list_notifications(session["email"])

    @router.post("/notifications/read-all")
    async def auth_mark_all_notifications_read(request: Request) -> dict[str, Any]:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")
        request.app.state.store.mark_all_notifications_read(session["email"])
        return request.app.state.store.list_notifications(session["email"])

    @router.post("/notifications/{notif_id}/read")
    async def auth_mark_notification_read(notif_id: int, request: Request) -> dict[str, Any]:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")
        request.app.state.store.mark_notification_read(session["email"], notif_id)
        return request.app.state.store.list_notifications(session["email"])

    @router.post("/newsletter/subscribe", response_model=None)
    async def auth_newsletter_subscribe(
        payload: NewsletterSubscribeRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            submitted_email = normalize_email(payload.email)
        except InvalidEmailError as exc:
            return _error_json(400, str(exc), field="email")

        # Strict guard: logged-in email MUST match subscribe email before any mail is sent.
        if submitted_email != session["email"]:
            return _error_json(
                403,
                f"Subscribe email must match your logged-in email ({session['email']}). No showcase email was sent.",
                field="email",
            )

        provider = _require_email_provider(request)
        try:
            await provider.send_newsletter_email(
                submitted_email,
                full_name=session.get("full_name") or "",
            )
        except EmailDeliveryOutageError as exc:
            return _error_json(503, str(exc))

        sub = request.app.state.store.set_newsletter_subscription(
            int(session["customer_id"]),
            submitted_email,
            subscribed=True,
        )
        request.app.state.store.create_notification(
            session["email"],
            title="Subscribed to Daily Brew Drop",
            message=f"Sent our featured coffee & vessel showcase email to {submitted_email}.",
            category="newsletter",
        )
        return {"subscribed": True, "email": submitted_email, "subscription": sub}

    @router.post("/newsletter/unsubscribe", response_model=None)
    async def auth_newsletter_unsubscribe(request: Request) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        sub = request.app.state.store.set_newsletter_subscription(
            int(session["customer_id"]),
            session["email"],
            subscribed=False,
        )
        request.app.state.store.create_notification(
            session["email"],
            title="Unsubscribed from Drop List",
            message=f"{session['email']} was removed from Daily Brew Morning Drop emails.",
            category="newsletter",
        )
        return {"subscribed": False, "email": session["email"], "subscription": sub}

    @router.get("/addresses")
    async def auth_list_addresses(request: Request) -> dict[str, Any]:
        session = _get_active_session(request)
        addresses = request.app.state.store.get_customer_addresses(int(session["customer_id"]))
        return {"addresses": addresses}

    @router.post("/addresses", response_model=None)
    async def auth_add_address(
        payload: CustomerAddressRequest, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        clean_label = " ".join((payload.label or "Home").strip().split())[:40] or "Home"
        try:
            clean_addr = _normalize_optional_address(payload.address)
        except ValueError as exc:
            return _error_json(400, str(exc), field="address")
        if not clean_addr:
            return _error_json(400, "Delivery address cannot be empty.", field="address")

        try:
            clean_pin = _normalize_optional_pincode(payload.pincode)
        except ValueError as exc:
            return _error_json(400, str(exc), field="pincode")
        if not clean_pin:
            return _error_json(400, "6-digit PIN code is required.", field="pincode")

        created = request.app.state.store.add_customer_address(
            int(session["customer_id"]),
            label=clean_label,
            address=clean_addr,
            pincode=clean_pin,
            is_default=payload.is_default,
        )
        customer = request.app.state.store.get_customer_by_email(session["email"])
        return {"added": True, "address": created, "customer": customer}

    @router.post("/addresses/{address_id}/default", response_model=None)
    async def auth_set_default_address(
        address_id: int, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            addresses = request.app.state.store.set_default_customer_address(
                int(session["customer_id"]), address_id
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        customer = request.app.state.store.get_customer_by_email(session["email"])
        return {"updated": True, "addresses": addresses, "customer": customer}

    @router.delete("/addresses/{address_id}", response_model=None)
    async def auth_delete_address(
        address_id: int, request: Request
    ) -> dict[str, Any] | JSONResponse:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        try:
            addresses = request.app.state.store.delete_customer_address(
                int(session["customer_id"]), address_id
            )
        except KeyError as exc:
            return _error_json(404, str(exc))
        customer = request.app.state.store.get_customer_by_email(session["email"])
        return {"deleted": True, "addresses": addresses, "customer": customer}

    @router.post("/logout")
    async def auth_logout(request: Request, response: Response) -> dict[str, Any]:
        session = _get_active_session(request)
        header_csrf = request.headers.get("x-csrf-token", "").strip()
        if not header_csrf or not secrets.compare_digest(header_csrf, session["csrf_token"]):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")

        request.app.state.store.revoke_auth_session(session["session_token_hash"])
        response.delete_cookie(SESSION_COOKIE_NAME, path="/")
        response.delete_cookie(CSRF_COOKIE_NAME, path="/")
        return {"authenticated": False}

    return router
