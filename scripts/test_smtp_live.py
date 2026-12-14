"""Controlled manual SMTP Email OTP smoke test (never auto-sends without confirmation)."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.email_config import EmailConfigError, load_smtp_settings
from backend.email_service import (
    EmailDeliveryOutageError,
    InvalidEmailError,
    RealSmtpEmailProvider,
    generate_otp_code,
    generate_otp_salt,
    hash_otp,
    normalize_email,
    validate_otp_format,
    verify_otp_hash,
)


async def main() -> int:
    print("Daily Brew — Controlled SMTP Email OTP Smoke Test")
    print("=" * 52)
    try:
        settings = load_smtp_settings(require_ready=True)
    except EmailConfigError as exc:
        print(f"Configuration error: {exc}")
        return 1

    print("Configuration summary (secrets redacted):", settings.safe_summary())
    provider = RealSmtpEmailProvider(settings)

    try:
        conn_status = provider.verify_smtp_connection()
    except EmailDeliveryOutageError as exc:
        print(f"SMTP connection check failed: {exc}")
        return 1
    print("SMTP handshake & login check:", conn_status)

    raw_recipient = input("\nEnter recipient email address for ONE test OTP (or blank to quit): ").strip()
    if not raw_recipient:
        print("Cancelled without sending email.")
        return 0

    try:
        recipient = normalize_email(raw_recipient)
    except InvalidEmailError as exc:
        print(f"Invalid email address: {exc}")
        return 1

    confirm = input(f"Type YES to send 1 real Email OTP to {recipient}: ").strip()
    if confirm != "YES":
        print("Aborted without sending email.")
        return 0

    otp_code = generate_otp_code()
    salt = generate_otp_salt()
    otp_digest = hash_otp(recipient, otp_code, salt, settings.otp_pepper)

    try:
        result = await provider.send_otp_email(recipient, otp_code, full_name="Smoke Test")
    except EmailDeliveryOutageError as exc:
        print(f"Failed to send email: {exc}")
        return 1

    print(f"Email dispatched to {result.to_email} (expires in {result.expires_in_seconds}s).")
    entered = input("Enter the 6-digit code received in your inbox: ").strip()
    try:
        valid_format = validate_otp_format(entered)
    except ValueError as exc:
        print(f"Format error: {exc}")
        return 1

    matched = verify_otp_hash(recipient, valid_format, salt, otp_digest, settings.otp_pepper)
    print(f"Hash verification result: {'APPROVED' if matched else 'REJECTED'}")
    return 0 if matched else 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
