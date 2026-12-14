"""SMTP email authentication configuration loader (backend-only; never expose secrets)."""

from __future__ import annotations

import os
import secrets
from dataclasses import dataclass

from dotenv import load_dotenv


class EmailConfigError(RuntimeError):
    """Raised when required SMTP configuration is missing or invalid."""


def _parse_bool(value: str | None, default: bool) -> bool:
    if value is None or not value.strip():
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class SmtpSettings:
    """Validated SMTP configuration; password and pepper are never included in summaries."""

    smtp_host: str
    smtp_port: int
    smtp_user: str
    smtp_password: str
    from_email: str
    from_name: str
    use_tls: bool
    email_auth_enabled: bool
    otp_pepper: str

    def is_ready(self) -> bool:
        return bool(self.smtp_host and self.smtp_port > 0 and self.smtp_user and self.smtp_password)

    def safe_summary(self) -> dict[str, object]:
        """Return non-secret SMTP configuration status safe for health endpoints."""
        return {
            "email_auth_enabled": self.email_auth_enabled,
            "smtp_host": self.smtp_host or "unset",
            "smtp_port": self.smtp_port,
            "smtp_user_configured": bool(self.smtp_user),
            "smtp_password_configured": bool(self.smtp_password),
            "use_tls": self.use_tls,
            "ready": self.is_ready(),
        }


def load_smtp_settings(*, require_ready: bool | None = None) -> SmtpSettings:
    """Load and validate SMTP settings from environment without printing secrets."""
    load_dotenv()

    smtp_host = os.getenv("SMTP_HOST", "").strip()
    raw_port = os.getenv("SMTP_PORT", "587").strip() or "587"
    try:
        smtp_port = int(raw_port)
    except ValueError as exc:
        raise EmailConfigError("SMTP_PORT must be a valid integer.") from exc

    smtp_user = os.getenv("SMTP_USER", "").strip()
    raw_password = os.getenv("SMTP_PASSWORD", "").strip()
    # Gmail App Passwords are often copied as 4-char space-separated groups.
    smtp_password = "".join(raw_password.split()) if smtp_host.lower().endswith("gmail.com") else raw_password
    from_email = os.getenv("SMTP_FROM_EMAIL", "").strip() or smtp_user
    from_name = os.getenv("SMTP_FROM_NAME", "Daily Brew").strip() or "Daily Brew"
    use_tls = _parse_bool(os.getenv("SMTP_USE_TLS"), default=True)
    email_auth_enabled = _parse_bool(os.getenv("EMAIL_AUTH_ENABLED"), default=False)
    otp_pepper = os.getenv("OTP_PEPPER", "").strip() or secrets.token_hex(32)

    must_validate = email_auth_enabled if require_ready is None else require_ready
    settings = SmtpSettings(
        smtp_host=smtp_host,
        smtp_port=smtp_port,
        smtp_user=smtp_user,
        smtp_password=smtp_password,
        from_email=from_email,
        from_name=from_name,
        use_tls=use_tls,
        email_auth_enabled=email_auth_enabled,
        otp_pepper=otp_pepper,
    )

    if must_validate and not settings.is_ready():
        raise EmailConfigError(
            "SMTP configuration is incomplete. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD."
        )

    return settings
