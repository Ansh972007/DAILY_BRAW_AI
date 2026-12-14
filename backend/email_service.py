"""Cryptographic 6-digit OTP generation/hashing and SMTP email delivery."""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import html
import re
import secrets
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from pathlib import Path
from typing import Any, Protocol

from backend.email_config import EmailConfigError, SmtpSettings

EMAIL_RE = re.compile(r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$")
OTP_CODE_RE = re.compile(r"^\d{6}$")
OTP_EXPIRY_SECONDS = 300  # 5 minutes


class InvalidEmailError(ValueError):
    """Raised when an email address is invalid or contains unsafe characters."""


class EmailDeliveryOutageError(RuntimeError):
    """Raised when SMTP delivery fails due to connection or server outage."""


@dataclass(frozen=True)
class EmailSendResult:
    """Non-secret confirmation of OTP email dispatch."""

    sent: bool
    to_email: str
    expires_in_seconds: int = OTP_EXPIRY_SECONDS


class EmailAuthProvider(Protocol):
    """Protocol implemented by RealSmtpEmailProvider and MockEmailProvider."""

    async def send_otp_email(self, to_email: str, otp_code: str, *, full_name: str = "") -> EmailSendResult: ...
    def verify_smtp_connection(self) -> dict[str, Any]: ...


def normalize_email(raw_email: str) -> str:
    """Validate and normalize an email address, blocking header injection characters."""
    cleaned = (raw_email or "").strip().lower()
    if not cleaned:
        raise InvalidEmailError("Please enter your email address.")
    if len(cleaned) > 254:
        raise InvalidEmailError("Email address is too long (maximum 254 characters).")
    if "\r" in cleaned or "\n" in cleaned:
        raise InvalidEmailError("Invalid newline characters in email address.")
    if "@" not in cleaned:
        raise InvalidEmailError("Email address must include '@' (e.g. you@example.com).")
    local, _, domain = cleaned.partition("@")
    if not local or not domain or "." not in domain:
        raise InvalidEmailError("Enter a complete email domain (e.g. you@gmail.com).")
    if not EMAIL_RE.match(cleaned):
        raise InvalidEmailError("Please enter a valid email address without spaces or invalid symbols.")
    return cleaned


def validate_otp_format(raw_code: str) -> str:
    """Ensure customer-entered OTP is a 6-digit numeric string."""
    code = (raw_code or "").strip()
    if not code:
        raise ValueError("Please enter the 6-digit verification code from your email.")
    if not code.isdigit():
        raise ValueError("Verification code must contain digits only (0–9).")
    if not OTP_CODE_RE.match(code):
        raise ValueError("Verification code must be exactly 6 digits.")
    return code


def generate_otp_code() -> str:
    """Generate a cryptographically secure 6-digit numeric OTP."""
    return f"{secrets.randbelow(1_000_000):06d}"


def generate_otp_salt() -> str:
    """Generate a random per-challenge salt."""
    return secrets.token_hex(16)


def hash_otp(email: str, otp_code: str, salt: str, pepper: str) -> str:
    """Compute keyed HMAC-SHA256 hash of an OTP (never store plaintext OTPs)."""
    message = f"{email}:{salt}:{otp_code}".encode("utf-8")
    return hmac.new(pepper.encode("utf-8"), message, hashlib.sha256).hexdigest()


def verify_otp_hash(email: str, otp_code: str, salt: str, expected_hash: str, pepper: str) -> bool:
    """Verify OTP against stored hash in constant time."""
    candidate = hash_otp(email, otp_code, salt, pepper)
    return hmac.compare_digest(candidate, expected_hash)


def _build_otp_message(
    *,
    from_email: str,
    from_name: str,
    to_email: str,
    otp_code: str,
    full_name: str = "",
) -> EmailMessage:
    clean_name = (full_name or "").strip()
    greeting_text = f"Hi {clean_name}," if clean_name else "Hi there,"
    greeting_html = f"Hi {html.escape(clean_name)}," if clean_name else "Hi there,"
    escaped_email = html.escape(to_email)

    msg = EmailMessage()
    msg["Subject"] = f"{otp_code} is your Daily Brew sign-in code"
    msg["From"] = f"{from_name} <{from_email}>"
    msg["To"] = to_email
    msg.set_content(
        f"{greeting_text}\n\n"
        f"Your Daily Brew verification code is: {otp_code}\n\n"
        "Enter this 6-digit code on the Daily Brew sign-in screen.\n"
        "This code expires in 5 minutes and works once.\n\n"
        "If you did not request this code, please ignore this email.\n\n"
        "— Daily Brew · 100% Arabica Cold Brew & Beans\n"
        "Need help? support@dailybrew.in"
    )
    msg.add_alternative(
        f"""\
        <!DOCTYPE html>
        <html lang="en">
          <body style="margin:0;padding:0;background-color:#050507;color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#050507;padding:32px 16px;">
              <tr>
                <td align="center">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#0D0E12;border:1px solid #262730;border-radius:20px;overflow:hidden;">
                    <tr>
                      <td style="height:4px;background:linear-gradient(90deg,#DF020B 0%,#E6B84D 100%);font-size:0;line-height:0;">&nbsp;</td>
                    </tr>
                    <tr>
                      <td style="padding:28px 32px 12px 32px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td style="font-size:20px;font-weight:800;letter-spacing:1.5px;color:#FFFFFF;text-transform:uppercase;">
                              <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background-color:#DF020B;vertical-align:middle;margin-right:8px;"></span>DAILY <span style="color:#DF020B;">BREW</span>
                            </td>
                            <td align="right">
                              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#1D1912;border:1px solid #594418;color:#E6B84D;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">
                                Security Code
                              </span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:12px 32px 8px 32px;">
                        <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:700;color:#FFFFFF;">
                          Confirm your Daily Brew sign-in
                        </h1>
                        <p style="margin:0 0 10px 0;font-size:14px;line-height:1.6;color:#E4E4E7;">
                          {greeting_html}
                        </p>
                        <p style="margin:0;font-size:14px;line-height:1.6;color:#A1A1AA;">
                          Use the 6-digit verification code below to verify <strong style="color:#F4F4F5;">{escaped_email}</strong> and open your Daily Brew customer dashboard.
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:22px 32px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#050507;border:1.5px solid #DF020B;border-radius:16px;">
                          <tr>
                            <td align="center" style="padding:22px 16px;">
                              <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#A1A1AA;margin-bottom:8px;">
                                One-Time Verification Code
                              </div>
                              <div style="font-family:'Courier New',Courier,monospace;font-size:36px;line-height:1.1;font-weight:800;letter-spacing:10px;color:#E6B84D;">
                                {otp_code}
                              </div>
                              <div style="margin-top:10px;font-size:12px;color:#D4D4D8;">
                                Valid for <strong style="color:#FFFFFF;">5 minutes</strong> &middot; Single-use only
                              </div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:0 32px 24px 32px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#13151C;border:1px solid #232632;border-radius:12px;">
                          <tr>
                            <td style="padding:12px 16px;font-size:12px;line-height:1.55;color:#A1A1AA;">
                              <strong style="color:#E6B84D;">Security tip:</strong> Daily Brew will never call or ask you to share this code. If you didn&apos;t try to sign in, you can safely ignore this email.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:16px 32px 26px 32px;border-top:1px solid #1E2028;font-size:11px;line-height:1.5;color:#71717A;">
                        &copy; 2026 Daily Brew &middot; 100% Arabica Cold Brew &amp; Beans<br />
                        Questions? Reply or contact <a href="mailto:support@dailybrew.in" style="color:#E6B84D;text-decoration:none;">support@dailybrew.in</a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
        """,
        subtype="html",
    )
    return msg


NEWSLETTER_FEATURED_ITEMS = [
    {
        "cid": "db_item_1",
        "asset": ("collection", "cup-kofee.png"),
        "title": "Daily Brew Kofee Smoke Cup",
        "price": "₹1,899",
        "mrp": "₹2,299",
        "tag": "SIGNATURE VESSEL",
        "speciality": "360° matte obsidian thermal wall engineered for zero condensation and pure crema retention.",
    },
    {
        "cid": "db_item_2",
        "asset": ("collection", "cup-iced-noir.png"),
        "title": "Daily Brew Classic Cold Brew (6-Pack)",
        "price": "₹540",
        "mrp": "₹600",
        "tag": "BESTSELLER · 200 ML × 6",
        "speciality": "18-hour cold extraction from 100% Chikmagalur Arabica with zero added sugar and smooth cacao finish.",
    },
    {
        "cid": "db_item_3",
        "asset": ("beans", "can-boss.png"),
        "title": "Daily Brew Hazelnut Cold Brew (6-Pack)",
        "price": "₹570",
        "mrp": "₹630",
        "tag": "VELVET AROMA DROP",
        "speciality": "Nut-free roasted hazelnut aroma infused into low-acid cold-brewed black coffee cans.",
    },
    {
        "cid": "db_item_4",
        "asset": ("beans", "packet-yellow.png"),
        "title": "Daily Brew Roasted Coffee Beans (250g)",
        "price": "₹399",
        "mrp": "₹449",
        "tag": "FRESH BATCH 088",
        "speciality": "Small-batch medium-dark roast with toasted almond, dark chocolate & caramel sweetness.",
    },
]


def _build_newsletter_showcase_message(
    *,
    from_email: str,
    from_name: str,
    to_email: str,
    full_name: str = "",
) -> EmailMessage:
    """Build a dark-themed HTML catalog showcase email with inline product images, specialties & prices."""
    clean_name = (full_name or "").strip()
    greeting_text = f"Hi {clean_name}," if clean_name else "Hi Coffee Purist,"
    greeting_html = f"Hi {html.escape(clean_name)}," if clean_name else "Hi Coffee Purist,"
    escaped_email = html.escape(to_email)

    assets_root = Path(__file__).resolve().parent.parent / "UI" / "public" / "assets"
    msg = EmailMessage()
    msg["Subject"] = "Welcome to Daily Brew Morning Drop — Featured Coffee, Vessels & Prices"
    msg["From"] = f"{from_name} <{from_email}>"
    msg["To"] = to_email

    plain_lines = [
        f"{greeting_text}\n",
        "You are officially subscribed to the Daily Brew Morning Drop!\n",
        "Featured Daily Brew Menu & Specialties:\n",
    ]
    item_cards_html: list[str] = []
    attached_cids: list[tuple[str, bytes, str]] = []

    for item in NEWSLETTER_FEATURED_ITEMS:
        plain_lines.append(
            f"- {item['title']} — {item['price']} (MRP {item['mrp']})\n  Speciality: {item['speciality']}"
        )
        img_path = assets_root.joinpath(*item["asset"])
        cid = item["cid"]
        has_img = False
        if img_path.is_file():
            try:
                attached_cids.append((cid, img_path.read_bytes(), "png"))
                has_img = True
            except OSError:
                has_img = False

        img_html = (
            f'<img src="cid:{cid}" alt="{html.escape(item["title"])}" width="84" '
            f'style="display:block;width:84px;height:auto;max-height:92px;object-fit:contain;border-radius:10px;" />'
            if has_img
            else '<div style="width:84px;height:84px;border-radius:12px;background:#141720;text-align:center;line-height:84px;color:#E6B84D;font-weight:700;font-size:12px;">BREW</div>'
        )

        item_cards_html.append(
            f"""
            <tr>
              <td style="padding:10px 0;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#11131B;border:1px solid #252936;border-radius:16px;">
                  <tr>
                    <td width="104" valign="middle" align="center" style="padding:14px;background-color:#08090D;border-right:1px solid #1E222E;border-radius:16px 0 0 16px;">
                      {img_html}
                    </td>
                    <td valign="middle" style="padding:14px 16px;">
                      <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#E6B84D;margin-bottom:4px;">
                        {html.escape(item["tag"])}
                      </div>
                      <div style="font-size:16px;font-weight:700;color:#FFFFFF;line-height:1.25;">
                        {html.escape(item["title"])}
                      </div>
                      <p style="margin:6px 0 10px 0;font-size:12px;line-height:1.5;color:#A1A1AA;">
                        {html.escape(item["speciality"])}
                      </p>
                      <div>
                        <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#DF020B;color:#FFFFFF;font-size:13px;font-weight:800;">
                          {html.escape(item["price"])}
                        </span>
                        <span style="margin-left:8px;font-size:11px;color:#71717A;text-decoration:line-through;">
                          {html.escape(item["mrp"])}
                        </span>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            """
        )

    plain_lines.append("\nUse member code BREW15 for 15% off cold brew drops.\n— Daily Brew · 100% Arabica")
    msg.set_content("\n".join(plain_lines))

    html_body = f"""\
    <!DOCTYPE html>
    <html lang="en">
      <body style="margin:0;padding:0;background-color:#050507;color:#F4F4F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#050507;padding:32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background-color:#0D0E12;border:1px solid #262730;border-radius:20px;overflow:hidden;">
                <tr>
                  <td style="height:4px;background:linear-gradient(90deg,#DF020B 0%,#E6B84D 100%);font-size:0;line-height:0;">&nbsp;</td>
                </tr>
                <tr>
                  <td style="padding:26px 28px 10px 28px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="font-size:20px;font-weight:800;letter-spacing:1.5px;color:#FFFFFF;text-transform:uppercase;">
                          <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background-color:#DF020B;vertical-align:middle;margin-right:8px;"></span>DAILY <span style="color:#DF020B;">BREW</span>
                        </td>
                        <td align="right">
                          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#1D1912;border:1px solid #594418;color:#E6B84D;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">
                            Morning Drop List
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:8px 28px 16px 28px;">
                    <h1 style="margin:0 0 10px 0;font-size:24px;line-height:1.25;font-weight:700;color:#FFFFFF;">
                      Welcome to Daily Brew&apos;s Signature Drops
                    </h1>
                    <p style="margin:0 0 8px 0;font-size:14px;line-height:1.6;color:#E4E4E7;">
                      {greeting_html}
                    </p>
                    <p style="margin:0;font-size:13px;line-height:1.6;color:#A1A1AA;">
                      Your verified account <strong style="color:#E6B84D;">{escaped_email}</strong> is now subscribed. Explore our flagship coffee vessels, cold brews, and fresh single-origin beans below:
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:4px 28px 18px 28px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      {''.join(item_cards_html)}
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 28px 24px 28px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#15120B;border:1px solid #594418;border-radius:14px;">
                      <tr>
                        <td style="padding:14px 18px;font-size:12px;color:#E4E4E7;">
                          <strong style="color:#E6B84D;">Member Offer:</strong> Use code <strong style="color:#FFFFFF;">BREW15</strong> on cold brew packs. You can unsubscribe anytime directly from the Daily Brew landing page.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 28px 24px 28px;border-top:1px solid #1E2028;font-size:11px;line-height:1.5;color:#71717A;">
                    &copy; 2026 Daily Brew &middot; Bengaluru Roastery &middot; 100% Arabica<br />
                    Sent exclusively to your verified login email: {escaped_email}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
    """
    msg.add_alternative(html_body, subtype="html")
    html_part = msg.get_payload()[1]
    for cid, img_bytes, subtype in attached_cids:
        html_part.add_related(
            img_bytes,
            maintype="image",
            subtype=subtype,
            cid=f"<{cid}>",
            filename=f"{cid}.{subtype}",
        )
    return msg


class RealSmtpEmailProvider:
    """Production SMTP email provider using stdlib smtplib + TLS."""

    def __init__(self, settings: SmtpSettings) -> None:
        if not settings.is_ready():
            raise EmailConfigError("SMTP settings must be configured before sending email.")
        self.settings = settings

    def _send_sync(self, msg: EmailMessage) -> None:
        context = ssl.create_default_context()
        if self.settings.smtp_port == 465 and not self.settings.use_tls:
            with smtplib.SMTP_SSL(
                self.settings.smtp_host, self.settings.smtp_port, timeout=12, context=context
            ) as server:
                server.login(self.settings.smtp_user, self.settings.smtp_password)
                server.send_message(msg)
            return

        with smtplib.SMTP(self.settings.smtp_host, self.settings.smtp_port, timeout=12) as server:
            server.ehlo()
            if self.settings.use_tls:
                server.starttls(context=context)
                server.ehlo()
            server.login(self.settings.smtp_user, self.settings.smtp_password)
            server.send_message(msg)

    def verify_smtp_connection(self) -> dict[str, Any]:
        """Verify SMTP handshake and login credentials without sending an email."""
        context = ssl.create_default_context()
        try:
            with smtplib.SMTP(self.settings.smtp_host, self.settings.smtp_port, timeout=12) as server:
                server.ehlo()
                if self.settings.use_tls:
                    server.starttls(context=context)
                    server.ehlo()
                server.login(self.settings.smtp_user, self.settings.smtp_password)
            return {"connected": True, "host": self.settings.smtp_host, "port": self.settings.smtp_port}
        except Exception as exc:
            raise EmailDeliveryOutageError(f"SMTP authentication/connection failed: {type(exc).__name__}") from exc

    async def send_otp_email(self, to_email: str, otp_code: str, *, full_name: str = "") -> EmailSendResult:
        """Send OTP email asynchronously off the event loop via SMTP."""
        msg = _build_otp_message(
            from_email=self.settings.from_email,
            from_name=self.settings.from_name,
            to_email=to_email,
            otp_code=otp_code,
            full_name=full_name,
        )
        try:
            await asyncio.to_thread(self._send_sync, msg)
            return EmailSendResult(sent=True, to_email=to_email)
        except Exception as exc:
            raise EmailDeliveryOutageError(
                f"Unable to deliver verification email via SMTP ({type(exc).__name__})."
            ) from exc

    async def send_newsletter_email(self, to_email: str, *, full_name: str = "") -> EmailSendResult:
        """Send featured Daily Brew showcase HTML email with item images & prices."""
        msg = _build_newsletter_showcase_message(
            from_email=self.settings.from_email,
            from_name=self.settings.from_name,
            to_email=to_email,
            full_name=full_name,
        )
        try:
            await asyncio.to_thread(self._send_sync, msg)
            return EmailSendResult(sent=True, to_email=to_email)
        except Exception as exc:
            raise EmailDeliveryOutageError(
                f"Unable to deliver newsletter email via SMTP ({type(exc).__name__})."
            ) from exc


class MockEmailProvider:
    """In-memory mock email provider for automated tests (never sends real emails)."""

    def __init__(self) -> None:
        self.outage = False
        self.sent_messages: list[dict[str, str]] = []
        self.sent_newsletters: list[dict[str, str]] = []
        self.last_otp_by_email: dict[str, str] = {}

    def verify_smtp_connection(self) -> dict[str, Any]:
        if self.outage:
            raise EmailDeliveryOutageError("Simulated SMTP outage.")
        return {"connected": True, "host": "mock-smtp", "port": 587}

    async def send_otp_email(self, to_email: str, otp_code: str, *, full_name: str = "") -> EmailSendResult:
        if self.outage:
            raise EmailDeliveryOutageError("Simulated SMTP outage.")
        self.last_otp_by_email[to_email] = otp_code
        self.sent_messages.append({"to_email": to_email, "full_name": full_name})
        return EmailSendResult(sent=True, to_email=to_email)

    async def send_newsletter_email(self, to_email: str, *, full_name: str = "") -> EmailSendResult:
        if self.outage:
            raise EmailDeliveryOutageError("Simulated SMTP outage.")
        self.sent_newsletters.append({"to_email": to_email, "full_name": full_name})
        return EmailSendResult(sent=True, to_email=to_email)
