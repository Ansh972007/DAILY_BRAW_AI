# Email OTP Authentication Security Architecture

Security controls governing Daily Brew customer authentication (`backend/email_config.py`, `backend/email_service.py`, `backend/auth_routes.py`, `backend/db.py`).

## Controls

1. **Cryptographic OTP Generation & Hashed Storage**
   - OTPs are generated strictly on the backend using `secrets.randbelow(1_000_000):06d`.
   - Plaintext OTPs are **never** stored in Postgres, logs, caches, or HTTP responses.
   - `email_otp_challenges` stores only `otp_salt` (16 random hex bytes) and `otp_hash` (`HMAC-SHA256(pepper=OTP_PEPPER, msg="{email}:{salt}:{code}")`).
   - Verification uses `hmac.compare_digest` to prevent timing side-channels.

2. **Expiration, Attempt Limits & Single-Use Consumption**
   - Hard OTP lifetime: `300` seconds (5 minutes). Expired challenges return `400` and are consumed.
   - Maximum failed attempts per challenge: `5`. Reaching 5 failed attempts consumes the challenge and returns `429`.
   - Prior unconsumed challenges for an email are invalidated when a new OTP is issued, and a verified challenge sets `consumed_at = NOW()` so OTP replay is impossible.
   - Resend cooldown: `60` seconds stored in `CacheBackend` (`RedisCache` / `InMemoryTTLCache`).

3. **Abuse & Rate Limiting**
   - `send-otp` / `resend-otp`: 10 requests/min per client IP and 5 requests/10min per normalized email address.
   - `verify-otp`: 15 attempts/min per client IP and 10 attempts/10min per email address.
   - Email header injection defense: `normalize_email` rejects `\r`, `\n`, control whitespace, and malformed domains before constructing any SMTP header.
   - Account-existence non-disclosure: `send-otp` behaves identically for new and existing customers prior to OTP verification.

4. **Session, Cookie, CSRF & CORS Hardening**
   - Session tokens are `secrets.token_urlsafe(32)`, stored in PostgreSQL (`auth_sessions`) only as SHA-256 digests (`session_token_hash`), and revoked cleanly (`revoked_at = NOW()`) on logout.
   - Cookie `db_session` sets `HttpOnly=True`, `SameSite=Lax`, and `Secure=true` in HTTPS production (`SESSION_COOKIE_SECURE=true`).
   - State-changing logout validates double-submit `X-CSRF-Token` matching the session's `csrf_token` (`secrets.compare_digest`).
   - `CORSMiddleware` explicitly restricts allowed origins to `FRONTEND_ORIGIN` (no wildcard `*` with `allow_credentials=True`).

5. **Secret Isolation**
   - `SMTP_USER`, `SMTP_PASSWORD`, and `OTP_PEPPER` never leave the backend process and are excluded from `SmtpSettings.safe_summary()`, `/api/health`, exceptions, and `ai-logs/`.
   - Automated tests (`pytest`) exclusively use `MockEmailProvider` so no external SMTP traffic occurs during CI/test runs.
