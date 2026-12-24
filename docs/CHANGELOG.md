# Changelog
## 2026-12-21
- SPA: POS, Staff (add employee without email, reset password, set manager PIN, role/active), Kitchen display, Audit log, Alerts, password change, approvals with notes.
- Cashier sees only POS + Menu; kitchen sees Kitchen.
- DB: 000007 approval integrity; 000008 remove redundant discount limit; 000009 SELECT grants for enterprise tables.
- Added source copy of Edge Function `staff-admin`.

- SPA: Command center, Ingredients + stock ledger, Recipes, Purchasing (suppliers, requests, approve, partial receive), Finance (actual vs calculated, expenses).

- DB 000010: service_role grants so the staff-admin function can create/reset employees (was failing with 403).

- SPA UX rework: grouped sidebar + mobile bottom bar with More sheet; POS redesigned (search, categories, big tiles, quick cash, live change, floating review bar, manager-PIN modal); online board hidden from nav.

- DB 000011/000012: attendance_events (immutable), attendance_corrections, attendance_summary, shifts (open/close/seal). SPA: Attendance + Shifts screens; Facebook link in footer.

- SPA: Report center (CSV/print), Website editor, Promotions/Privacy/Terms pages, approvals inbox across modules; modals close on navigation.

## 2026-12-22 — Wording, grammar and UI polish
- Customer: fixed duplicate "Locations/Contact" menu (now "Visit us"); phone now has a scrollable menu row; sizes shown as (Large)/(Medium); Home shows one card per drink (no duplicate sizes); menu ordered by category; opening-hours placeholder; clearer login error; Enter key submits login/register.
- Staff/Manager/Owner: "Reports" renamed "Sales overview", "Report center" renamed "Reports"; "Out" → "Log out"; plural fixes; "(PHP)" → "(₱)"; status and payment labels shown in plain words (Ready, GCash, Pick-up…) including in report tables/CSV.
- UI: card hover, button press, focus ring, fade-in on page change, popup/sheet animation, toast animation, cart badge bump, table row hover.
- Data: owner profile name capitalised ("Kian Luzon").

## 2026-12-22 — Face attendance kiosk
- New `#/kiosk` portal, Face attendance page (enrol with consent, remove, kiosk setup, retention, kiosk log with photos), server-side matching, Manager-approved manual punch. See docs/FACE_ATTENDANCE.md.
- Fixed: first-ever Time in could not be recorded (found by test); kiosk off now frees the account; sidebar now scrolls on short screens.
- Camera is now allowed for this site only (Permissions-Policy camera=(self)).

## 2026-12-22 — Legal pages and internal/public separation
- Privacy Policy (13 sections), Terms & Conditions (15 sections) and new "How ordering works" page, with contents list, effective date, version and print/PDF. Customer-facing only: no staff, audit or biometric-kiosk details.
- Removed the "draft" banner from the public legal pages. No legal-compliance claim is made on them.
- Public login now asks for Email only. Staff sign-in moved to `/#/stafflogin` (not linked publicly). Staff, sign-in and kiosk pages are marked noindex.
- Employee face-attendance notice is now 9 sections (internal, shown only when enrolling) and is version MYFU-FACE-v2.
- Kiosk detection hardened. Docs index marked INTERNAL.

## 2026-12-22 — Kiosk redesign
- Face-ID style kiosk: full-screen camera, oval guide, scan animation, success/fail colours, sound, automatic recording with 3-second cancel, full-screen and keep-awake.

## 2026-12-22 - Kiosk: recognition only, liveness check

- Kiosk is now recognition only: no name list and no manual request form. If a face is not recognised the screen shows "Try again" and, after two failures, asks the person to see a Manager. Corrections are made only by a Manager in Attendance.
- Migration 16: `kiosk_ready()` added; `kiosk_roster()` and `kiosk_request_manual()` no longer executable by signed-in users.
- Basic liveness check (head turn, landmark yaw range >= 0.10 within 9 s) and double confirmation (two separate frontal frames must return the same person). Owner can switch the head-turn check off in Face attendance (`site_content.face_liveness`).
- Enrolment accepts only frontal samples (5 recommended).
- Measured with sample photos (20 faces, tiny detector): different people min distance 0.503 (0 pairs under 0.50); same face with synthetic light/blur/rotation changes max 0.343. Small, mostly frontal, artificial variations: NOT a calibration on MYFU staff. Thresholds 0.45 / margin 0.06 and the head-turn threshold must be tested with the real team on the real tablet. A video replay may still fool the head-turn check; still photos are rejected.

## 2026-12-22 - Head-turn check is now opt-in

- The head-turn liveness check is OFF by default (it is not calibrated on real people and could block real staff). The Owner can turn it on in Face attendance after testing with the whole team.

## 2026-12-22 - Drink size picker and grouped POS tiles

- Customer menu/home: one card per drink ("From ₱59"); tapping opens a sheet with Small/Medium/Large, quantity and "Add to order". Esc/backdrop closes it.
- POS: one tile per drink with S/M/L buttons (out-of-stock sizes disabled).
- Note: direct uploads to the Worker (source "api") replace what GitHub builds. The site should be deployed only by pushing to `main`.

## 2026-12-23 - Online payment in the site

- Checkout shows "Pay now online (GCash, Maya or card)" when PayMongo is configured; otherwise it is hidden. Track page shows a "Pay online" button for unpaid orders and "Payment received" when paid.
- Worker allows POST `/functions/v1/create-payment`.
- See docs/PAYMONGO.md.

## 2026-12-23 - Editable menu and database hardening

- Menu (Owner/Admin): Add item (with optional Small/Medium/Large prices created together), Edit (name, category, price, station, photo upload resized in the browser, stock tracking, availability), Categories (rename, order, hide, add). Items are hidden, never deleted. Every change is written to the audit log.
- Migration 17: removed TRUNCATE/TRIGGER/REFERENCES table privileges from `anon` and `authenticated` on all public tables (browser roles never need them).
- Modal dialogs now sit above the phone navigation bar.

## 2026-12-23 - Payment function fix, owner phone navigation

- Fixed: "Pay online" returned "Order not found" because the payment Edge Function (service role) had no permission to read orders. Migration 18 grants only what it needs (read orders/items, update `orders.pay_online`, read/insert `payment_attempts`). Verified it still cannot change an order total.
- Phone bottom bar is now role-aware: Owner/Admin/Manager see Command center, Online orders, Menu, Staff, then More. The link to the public site in the staff menu is now "View site" (the editor is "Website").

## 2026-12-23 - Installable app, Settings, customer tracking portal, password reset

- Installable app (PWA): manifest, icons, service worker (never caches `/api/`; pages always fresh), offline page, public "Get the app" page. Not a Play Store/App Store app (those need developer accounts).
- Settings (Owner/Admin): business details (name, address, phone, receipt footer), theme (presets + custom main/accent colors with readability checks and reset), POS (order types, default type, payment methods, quick cash buttons, table field, receipt after sale, paper width). Saved to `site_content` / `settings`, audited, applied immediately.
- Customer tracking portal `#/track`: find an order by order number + phone (`find_order`, migration 19), recent orders on the device, "Track order" in the menu, link to account for all orders.
- Forgot password / reset password pages (`#/reset`, `#/newpass`) and friendlier sign-up errors. The Supabase Auth Site URL and Redirect URLs must include the site address for reset and confirmation links to work.

## Payment verification fallback
- New edge function `verify-payment` (no dependency on the PayMongo webhook), allowed in the Worker as POST only.
- Track page checks payment on load and offers "I already paid. Check my payment".

## Internal documentation
- Added SYSTEM_ARCHITECTURE, DATABASE_STRUCTURE, PERMISSION_MATRIX, SECURITY_AUDIT, KNOWN_ISSUES, written from the live database state.

## Guest chat, schedules
- Guest customer chat without an account (`guest_chat_send`, `guest_chat_read`; rate limited; internal notes never returned). Chat button hidden on staff and login pages (the hidden attribute was being overridden by CSS).
- Work schedules: table `work_schedules`, RPC `set_schedule`, screen `schedule.js` (managers edit a week grid; staff see their own week).
- Tested leave, messages, customer support and announcements against the real database with rollback tests (customer isolation, internal notes hidden, cashier cannot approve own leave) and UI mocks.

## Dashboard redesign and dark mode
- Command center redesigned from the Owner's reference: welcome banner, store status card, KPI row, sales chart (Today / 7 days / 30 days), recent orders, quick access, notifications. All figures come from the database; trends show only when yesterday has data. No photos or branding were copied from the reference.
- Staff sidebar is espresso brown by default and follows the Settings theme when a custom color is chosen.
- Dark mode: follows the device setting, toggle in the website footer and Settings > Theme.

## Access control, support hours, group chat
- Owner Settings > Screen access: switch screens off per role (narrowing only, audited). Server rules by role are unchanged and remain the real protection.
- Settings > Customer chat: support hours, welcome and closed messages; the chat window shows them using Philippine time.
- Staff messenger: group chats (pick several people).

## 2026-12-24 — Co-owner, kiosk-only, glass UI
- New roles `co_owner` (almost Owner; cannot change/remove the Owner or screen access) and `kiosk` (face recognition + punches only, locked to #/kiosk).
- `staff_ip_ok` now exempts co_owner so an IP policy cannot lock them out.
- Staff footer is a compact bar pinned to the bottom; phone-safe.
- Glass + bubble visual layer across website, staff screens, modals (translucent, blurred, floating soft bubbles, bouncy hover; respects dark mode and reduced motion).

## 2026-12-24 — Receipt, intro, support button, AI support
- Receipt in sales-invoice layout; Tax/BIR fields in Settings (no invented numbers).
- 8.5 s branded intro with Skip, once per session, honest status text.
- Customer support button auto-hide settings; "Chat with support" in My account.
- AI customer support: edge function `support-ai`, `support_messages.is_ai`, Owner toggle. Needs ANTHROPIC_API_KEY (Owner adds it in Supabase Secrets).

- Seasonal themes: Owner-approved, date-scheduled (Asia/Manila), banner and colours on the customer site only.

- AI advertising (drafts, approval, honest status). Needs ANTHROPIC_API_KEY. No Facebook publishing.

- Seasonal UI engine (`seasons.js`): theme tokens across customer and staff screens, 10 individually switchable real animations, live switching, reduced-motion safe.

## 2026-12-24 (website ads, lag, install)
- AI advertising now shows ON THE WEBSITE (Home and Promotions). Publish with an end date, take down any time, auto-hidden when expired, paused, stopped, or product off menu. Full automation publishes at once. No Facebook posting.
- Lag: removed backdrop blur from cards and animated bubbles; slower sync poll.
- Install app button now works (Install prompt, or clear steps when the browser offers none).
