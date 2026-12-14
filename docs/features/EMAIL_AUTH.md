# Email OTP Authentication (`EMAIL_AUTH`)

Customer registration and sign-in for the Daily Brew storefront (`UI/`) using backend-generated 6-digit OTPs delivered over SMTP.

## Flow Overview

1. Customer opens **LOG IN** in `UI/src/components/FloatingPillNavbar.jsx` -> renders `UI/src/components/CustomerLoginPage.jsx`.
2. **Step 1 (`POST /api/v1/auth/email/send-otp`)**:
   - Customer submits email address (and optional full name / order phone link) via an animated submit button (`CovaPillButton` `type="submit"` + spinner/progress indicator).
   - Wrong/incomplete input triggers field-level border highlights, inline guidance (`field` + `detail`), shake feedback, and a failure notification toast (`UI/src/components/NotificationBanner.jsx`).
   - Backend validates & normalizes the email (`normalize_email`), optional name, and optional phone, enforces IP and per-email rate limits plus a 60-second resend cooldown, generates a cryptographic 6-digit OTP (`secrets.randbelow(1_000_000)`), computes a salted `HMAC-SHA256` digest with server `OTP_PEPPER`, invalidates prior unconsumed challenges, stores only `{email, otp_salt, otp_hash, expires_at}` in `email_otp_challenges` (5-minute TTL), and dispatches a styled Daily Brew HTML + text OTP email via `RealSmtpEmailProvider` (`smtplib` TLS), then redirects the user smoothly to Step 2.
3. **Step 2 (`POST /api/v1/auth/email/verify-otp` / `resend-otp`)**:
   - Customer enters the 6-digit OTP into an interactive 6-slot code display with live 5-minute countdown and 60s resend cooldown.
   - Wrong OTP codes return remaining attempt counts (`remaining_attempts`); expired or locked challenges return actionable guidance; phone link conflicts return `409` without consuming a valid challenge.
   - On match, the challenge is marked `consumed_at = NOW()` (single-use), customer is found or created in `customers` (`email_verified = TRUE`), a server-side session token is stored hashed (`SHA-256`) in `auth_sessions`, cookies `db_session` (`HttpOnly`, `SameSite=Lax`) and `db_csrf` are set, and the user enters `UI/src/components/CustomerDashboard.jsx` with a verified welcome notification toast.

## API Endpoints (`backend/auth_routes.py`)

| Method & Path | Purpose | Rate Limit / Guard |
| --- | --- | --- |
| `POST /api/v1/auth/email/send-otp` | Send initial 6-digit OTP email | 10/min per IP, 5/10min per email, 60s cooldown |
| `POST /api/v1/auth/email/resend-otp` | Re-issue 6-digit OTP email | Enforces 60s cooldown (`429` if active) |
| `POST /api/v1/auth/email/verify-otp` | Verify OTP & set session cookies | Max 5 failed attempts (`429`), 5-min expiry (`400`) |
| `GET /api/v1/auth/me` | Return authenticated customer profile | Requires valid `db_session` cookie (`401`) |
| `GET /api/v1/auth/my-orders` | Return orders matching linked customer phone | Requires valid `db_session` cookie (`401`) |
| `POST /api/v1/auth/logout` | Revoke session and clear cookies | Requires `db_session` + matching `X-CSRF-Token` (`403`) |

## Configuration (`.env`)

See `.env.example` for placeholder names (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `SMTP_USE_TLS`, `EMAIL_AUTH_ENABLED`, `OTP_PEPPER`, `FRONTEND_ORIGIN`, `SESSION_TTL_SECONDS`, `SESSION_COOKIE_SECURE`). Secrets live only in `.env` (gitignored). Note that for Gmail (`smtp.gmail.com`), whitespace in pasted 16-character App Passwords is stripped automatically in `backend/email_config.py`.

## Testing

- **Automated tests (no real email sent):** `pytest tests/test_phase4_email_auth.py -v` uses `MockEmailProvider` plus live PostgreSQL roundtrip checks.
- **Controlled live SMTP verification:** `.\.venv\Scripts\python.exe scripts/test_smtp_live.py` performs a read-only SMTP TLS handshake/login check first and only sends 1 real test OTP after the operator enters a recipient email and types `YES`.
