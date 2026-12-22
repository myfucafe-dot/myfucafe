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
