# 2026-12-14 — Customer Storefront Studio, Order Lifecycle, Notifications, Newsletter & Owner Reviews

## Scope
Captured authentic implementation and owner-driven UI/UX review iterations after `AUTH-002` (`SMTP Email OTP`):

- **Split Auth, Address Book & Checkout (`UI/` + `backend/`):**
  - Separated Sign Up vs Log In flows (`CustomerLoginPage.jsx`), added multi-address book CRUD (`customer_addresses`, `CustomerProfilePage.jsx`), payment method selection (`OrderBagDrawer.jsx`), and live 10-minute prep + 2-minute note-edit & cancel order timers.
- **Full Order Lifecycle & Master-Detail Studio:**
  - Added PostgreSQL transitions (`packed` -> `shipped` -> `delivered` -> `returned`) with `return_reason` & `status_updated_at` (`backend/db.py`, `backend/auth_routes.py`).
  - Rebuilt `CustomerOrdersPage.jsx` into a Master-Detail Studio displaying overlapping product thumbnails, a sticky Order Spotlight deck, 3-node milestone progress bar, studio product pedestals (`catalogResolver.js`), boarding-pass logistics/billing receipt, and return reason selector.
- **Brew Buddy Full-Window Chat Ordering & Product Visuals:**
  - Removed obstructive 360° controls on storefront cup cards, added animated cart steppers, and updated `BrewBuddyPage.jsx` + `catalogResolver.js` so ordering or asking about coffee renders item images, specs, Add to Bag, and instant PostgreSQL checkout inside chat.
- **Newsletter Email-Match Guard & Showcase Template:**
  - Added `newsletter_subscriptions`, kept subscribed email visible with an Unsubscribe toggle (`ReviewsLocationsFooterSection.jsx`), enforced exact equality against the signed-in session email (`403` + zero emails on mismatch), and built a dark HTML showcase email with inline CID product images, specialties, and ₹ pricing (`backend/email_service.py`).
- **Timestamped Persistent Notifications, Favicon & Bean-Cutout Loader:**
  - Added `user_notifications` table + `/api/v1/auth/notifications*` endpoints, header `NotificationBellMenu.jsx`, luminous `NotificationBanner.jsx`, and shared `notificationTemplates.js`.
  - Converted uploaded emblem into transparent circular `UI/public/favicon.png` and `UI/public/favicon.ico`.
  - Refined `BrandIntroCurtain.jsx` per repeated owner feedback to a lag-free 1×-viewport 2D `<canvas>` coffee-bean aperture showing the backed website with a dark `#000000` crease and `DAILY BREW` reveal underneath.

## Commands & Observed Results
- `.\.venv\Scripts\python.exe scripts/seed_postgres.py` -> exited `0` (`Seeded PostgreSQL successfully: {'products': 4, 'orders': 1000, 'tickets': 120}`)
- `Push-Location UI; npm run build; Pop-Location` -> exited `0` (`vite v5.4.21`, `1964 modules transformed`, `✓ built in 15.39s`)
- `.\.venv\Scripts\python.exe -m pytest -v` -> exited `0` (`30 passed, 1 warning in 9.34s`, using `MockEmailProvider` plus live PostgreSQL roundtrips)
- `git commit` (`2647954`) + `git -c http.sslBackend=openssl push origin phase-1-baseline` -> pushed cleanly to `origin/phase-1-baseline` (no `.env` or secret leaks)
