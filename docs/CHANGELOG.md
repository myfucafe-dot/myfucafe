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
