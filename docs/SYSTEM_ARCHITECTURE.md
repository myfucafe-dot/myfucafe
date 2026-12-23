# MYFU Café: System Architecture

Last checked: 2026-12-23. Describes what is actually deployed, not the long-term target.

## Parts
| Part | What it is | Where |
|---|---|---|
| Website + staff apps | One single-page app (`apps/site/public/index.html`, `portal.js`), hash routes. Public site, ordering, tracking, POS, kitchen, orders, attendance, kiosk, team, reports, settings. | Cloudflare Worker `myfucafe` |
| Worker | Serves the app, proxies `/api/*` to Supabase, adds security headers. Allowed paths only: `/rest/v1/`, `/auth/v1/`, `/functions/v1/staff-admin`, `create-payment` (POST), `verify-payment` (POST). | `apps/site/src/worker.js` |
| Database + Auth | Supabase Postgres 17 (project `myfu-development`, Tokyo). RLS on every table. Business actions are SECURITY DEFINER functions (RPC) that check the caller's role. | `supabase/migrations/` |
| Edge functions | `staff-admin` (create staff), `create-payment`, `paymongo-webhook`, `verify-payment` | Supabase |
| Source of truth | GitHub `myfucafe-dot/myfucafe`, branch `main`. A push builds and deploys automatically (Workers Builds). | GitHub |

## Deviation from the master prompt
The master prompt describes seven separate Next.js applications on separate domains. The running system is one app with role-based screens, because it was built and verified that way and no domains are owned yet. Splitting is possible later but is a rebuild, not a small change. It needs the Owner's decision.

## Data flow
Browser -> Worker `/api/*` -> Supabase REST/Auth/Functions. The browser only holds the public publishable key. The service-role key exists only inside Supabase edge functions.

## Payments
Customer order -> `create-payment` makes a PayMongo Checkout Session -> customer pays on PayMongo -> `paymongo-webhook` (signed) or `verify-payment` (asks PayMongo directly) -> `apply_online_payment` (service role only, idempotent, amount-checked). No card data touches this system. Test mode only until the PayMongo account is upgraded.

## Attendance and face recognition
Shared kiosk tablet, recognition only. Face descriptors are matched server-side. Consent, retention and an audit trail are stored. Attendance events are immutable; corrections are separate and need Manager approval.
