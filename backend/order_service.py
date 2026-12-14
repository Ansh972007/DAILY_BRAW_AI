"""Pure Part C business logic: query classification, late-shipment flags, and reply templates."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any

ORDER_ID_RE = re.compile(r"^DB\d+$", re.IGNORECASE)
AWB_RE = re.compile(r"^[A-Z]{2}\d{4,}$", re.IGNORECASE)


def classify_search_query(raw_query: str) -> tuple[str, str]:
    """Classify a search query into ('order_id' | 'awb' | 'phone', normalized_value)."""
    q = raw_query.strip()
    if not q:
        raise ValueError("Search query cannot be empty.")
    if len(q) > 64:
        raise ValueError("Search query is too long (max 64 characters).")

    if ORDER_ID_RE.match(q):
        return "order_id", q.upper()
    if AWB_RE.match(q):
        return "awb", q.upper()

    digits = re.sub(r"\D", "", q)
    if len(digits) >= 7:
        return "phone", digits[-10:]
    return "phone", q


def _to_utc(dt_value: datetime | str) -> datetime:
    if isinstance(dt_value, str):
        parsed = datetime.fromisoformat(dt_value.replace("Z", "+00:00"))
    else:
        parsed = dt_value
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def is_late_shipment(
    status: str,
    created_at: datetime | str,
    now: datetime | None = None,
    threshold_days: int = 7,
) -> bool:
    """Return True if an order has been in 'shipped' status for >7 days without delivery."""
    if status.strip().lower() != "shipped":
        return False
    ref_now = _to_utc(now or datetime.now(timezone.utc))
    order_dt = _to_utc(created_at)
    return (ref_now - order_dt).total_seconds() > threshold_days * 86400


def build_suggested_reply(order: dict[str, Any] | None, customer_name: str = "there") -> str:
    """Generate a localized, editable suggested reply based on the customer's latest order status."""
    if order is None:
        return (
            f"Hi {customer_name}, we could not find an order linked to your phone number yet. "
            "Could you please share your Daily Brew Order ID (e.g. DB10231) so our support team can check right away?"
        )

    name = order.get("customer_name") or customer_name
    order_id = order.get("order_id", "")
    status = str(order.get("status", "")).strip().lower()
    courier = order.get("courier") or "our courier partner"
    awb = order.get("awb") or "pending AWB"
    late = bool(order.get("late_shipment_flag"))

    if status == "packed":
        return (
            f"Hi {name}, your order {order_id} is packed and ready for pickup. "
            "Your courier AWB tracking link will be shared via WhatsApp and email as soon as it is dispatched (usually within 1–2 business days)."
        )
    if status == "shipped":
        if late:
            return (
                f"Hi {name}, we sincerely apologize for the delay on order {order_id} via {courier} (AWB: {awb}). "
                "Since it has been in transit for over 7 days, we have flagged this for priority escalation with the courier and will update you within 24 hours."
            )
        return (
            f"Hi {name}, your order {order_id} has been shipped via {courier} (AWB: {awb}). "
            "Standard delivery takes 3–7 business days depending on pin code—thank you for your patience!"
        )
    if status == "delivered":
        return (
            f"Hi {name}, our records show order {order_id} (AWB: {awb}) was delivered. "
            "If you haven't received the package or noticed any damage, please reply here within 48 hours and we will resolve it immediately."
        )
    if status == "returned":
        return (
            f"Hi {name}, order {order_id} (AWB: {awb}) was marked as returned in transit. "
            "Please confirm if you would prefer a free reshipment or a full refund so we can process it right away."
        )

    return (
        f"Hi {name}, thank you for reaching out about order {order_id} (current status: {status}). "
        "Our support team is checking the latest courier update and will reply shortly."
    )
