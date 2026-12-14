# SMTP Email OTP Authentication Implementation Log — 2026-12-14

## Discovery & Strategy Change

- Owner directed dropping Twilio SMS OTP completely and replacing customer authentication with **SMTP Email OTP** while keeping the existing Twilio account untouched.
- Audited repository: `UI/` uses Vite + React 18 (not Next.js); preserved Daily Brew storefront styling (`FluidShaderBackground`, `CovaPillButton`, `KineticMaskTitle`) and Part B/C features.
- Confirmed zero non-auth features used `twilio`; uninstalled `twilio` from `.venv` and removed Twilio auth files/docs (`backend/twilio_config.py`, `backend/twilio_service.py`, `scripts/test_twilio_live.py`, `tests/test_phase4_phone_auth.py`, and Twilio/Phone auth feature & security docs).

## Implementation

- `.env.example` & local gitignored `.env`: Replaced `TWILIO_*` / `PHONE_AUTH_ENABLED` variables with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `SMTP_USE_TLS`, `EMAIL_AUTH_ENABLED`, and `OTP_PEPPER` (values redacted and excluded from repo/logs).
- `backend/email_config.py`: Validates SMTP env configuration safely without logging secrets; strips spaces from pasted Gmail App Passwords for `smtp.gmail.com`.
- `backend/email_service.py`: Generates cryptographic 6-digit OTPs (`secrets.randbelow(1_000_000)`), hashes OTPs via per-challenge salt + `OTP_PEPPER` `HMAC-SHA256`, enforces constant-time comparison (`hmac.compare_digest`), and implements `RealSmtpEmailProvider` + `MockEmailProvider` (used in `pytest`).
- `backend/db.py`: Migrated `customers` idempotently (`email`, `email_verified`, `email_verified_at`, nullable `phone_e164`) and created `email_otp_challenges` table + challenge/customer/session methods.
- `backend/auth_routes.py` & `backend/app.py`: Implemented `/api/v1/auth/email/send-otp`, `/resend-otp`, `/verify-otp`, `/me`, `/my-orders`, `/logout` with 5-minute TTL, 5 max attempts, 60s resend cooldown, IP & email sliding rate limits, `HttpOnly` + `SameSite=Lax` cookies, CSRF header check on logout, and restricted CORS.
- `UI/src/components/`: Updated `CustomerLoginPage.jsx` to 2-step Email OTP verification and updated `CustomerDashboard.jsx` & `FloatingPillNavbar.jsx` to display verified email details.
- `scripts/test_smtp_live.py`: Added controlled interactive SMTP verification tool (checks TLS handshake & login read-only first; prompts recipient + `YES` confirmation before sending one email).
- `tests/test_phase4_email_auth.py`: Added unit, API, security, and live PostgreSQL roundtrip tests using `MockEmailProvider`.

## Verification

- `.\.venv\Scripts\python.exe scripts/seed_postgres.py` → `Seeded PostgreSQL successfully: {'products': 4, 'orders': 1000, 'tickets': 120}` (applied updated `customers` columns and `email_otp_challenges` table).
- `.\.venv\Scripts\python.exe -m pytest -v` → `27 passed in 4.55s` (zero failures, zero skipped; covers mock Email OTP, styled HTML email template, field-level wrong-detail validation, `PhoneConflictError` handling, and live PostgreSQL auth roundtrip plus Phase 1–3 tests).
- `Push-Location UI; npm run build; Pop-Location` → `✓ 1956 modules transformed`, `✓ built in 15.30s` (with `CovaPillButton` submit/loading fix, `NotificationBanner.jsx`, 6-box OTP entry, and dashboard verified welcome toast).
- Read-only SMTP TLS login verification (`RealSmtpEmailProvider.verify_smtp_connection()`) → `{'connected': True, 'host': 'smtp.gmail.com', 'port': 587}` (zero emails sent).
- Interactive live OTP send check (`scripts/test_smtp_live.py`) awaits explicit user recipient confirmation.
