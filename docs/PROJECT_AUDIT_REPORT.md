# MYFU Café — Project Audit (2026-12-21)
Status key: WORKING = tested · PARTIAL · BACKEND ONLY (DB function exists, no screen) · NOT IMPLEMENTED.
"Tested" below means rollback SQL tests against the real Supabase project; the live site UI was NOT tested in a real browser from our sandbox (network blocked).

## Stack detected
Cloudflare Worker `myfucafe` (static SPA `apps/site` + proxy `/api` → Supabase), Supabase project `myfu-development` (Postgres 17, Auth, 1 Edge Function `staff-admin`), GitHub `myfucafe-dot/myfucafe`. Legacy Next.js app in `apps/website` is no longer deployed.

## Feature classification
| Module | Status | Notes |
|---|---|---|
| Public website, menu, cart, online order, order tracking | PARTIAL | Built by other session; code reviewed, DB functions reviewed; store is currently PAUSED; not browser-tested by us |
| Auth (email/password, customers) | WORKING | Sign-up always creates `customer` |
| Employee login by Employee ID (no email) | PARTIAL | Edge function `staff-admin` + login mapping; DB path not end-to-end tested with real Auth |
| Roles/RLS (owner, admin, manager, cashier, kitchen, customer) | WORKING | Rollback tests: cashier cannot read audit/costs/suppliers, cannot change price/stock/store |
| POS (walk-in) | PARTIAL | complete_sale tested in SQL; UI untested in browser; no variants/add-ons/shifts/cash drawer/refund |
| Manager ID + PIN discount | PARTIAL | `authorize_discount` + `complete_sale_authorized` exist; UI modal added; valid-PIN path not tested (no PINs set yet) |
| Kitchen display | PARTIAL | send_to_kitchen/kitchen_set_status tested in SQL (flow, duplicate blocked); UI untested in browser; single station per product |
| Approvals (void/refund/discount) | PARTIAL | Self-approval blocked, ref numbers, tested in SQL. Not the full multi-level engine |
| Inventory | PARTIAL | Stock adjust + ledger tables exist; recipes/ingredients tables exist (BACKEND ONLY, no UI) |
| Procurement, suppliers | BACKEND ONLY | Tables/functions exist; no UI |
| Attendance | PARTIAL | clock_in/out exist; no UI, no corrections |
| Finance (expenses, summary) | BACKEND ONLY | |
| Reports | PARTIAL | Sales report screen from other session |
| Audit log | WORKING (view) | Owner/admin view added; append-only trigger exists |
| Notifications | PARTIAL | View added; created by send_to_kitchen only |
| Owner Command Center, Website/Facebook mgmt, System Admin/Updates, Turnstile, PayMongo | NOT IMPLEMENTED | |

## Findings fixed in this round
- `kitchen_tickets`, `notifications`, etc. lacked SELECT privilege → Kitchen/Alerts screens would have failed (fixed, migration 000009).
- `decide_approval` allowed self-approval; `request_approval` had no ownership/duplicate checks (fixed, 000007).
- Cashier saw Dashboard/Orders (now POS + Menu only).

## Known risks
- Two Claude sessions change the same DB; the other session's migrations are not all in Git yet (only applied in Supabase).
- GitHub repo is public and first commits show owner email.
- Auth leaked-password protection off; no Turnstile; no rate-limit beyond place_order and PIN lockout.
- Employee internal logins use `<id>@staff.myfu.invalid` (non-routable, no mail ever sent).
