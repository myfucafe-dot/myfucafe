# MYFU Café — Development Status

Last updated: 2026-12-20

Legend: VERIFIED = checked directly. USER-REPORTED = owner said so. UNKNOWN = not yet checked.

## Infrastructure checklist

| Component | Existing status | Configuration status | Missing requirements | Next action | Cost implications |
|---|---|---|---|---|---|
| Supabase account | VERIFIED: organization "myfu-cafe." exists | Not configured for MYFU | Decision on project naming/region | See Supabase row below | Free plan assumed; verify |
| Supabase project (development) | VERIFIED: 1 project, now named `myfu-development` (ref mprkveuensckimrldire), ACTIVE_HEALTHY, Postgres 17, region ap-northeast-1 (Tokyo). Owner decided 2026-12-20 to keep this one. The dashboard shows a "PRODUCTION" label next to the branch name `main`; that is only Supabase's label for the default branch, not a production database. | VERIFIED: migration `foundation_schema` applied (13 tables, RLS on all, 6 server functions). No data yet. Renamed by owner (seen in screenshot). A restart was in progress at 3:19 PM; status afterwards was ACTIVE_HEALTHY. | No owner account exists yet. | Create first owner login (see below) | Free (free plan, 1 project) |
| Supabase production project | Does not exist | n/a | Separate project required before launch | Create only when going live | Likely paid plan for production; verify |
| GitHub account | UNKNOWN | UNKNOWN | Need owner to confirm | Owner checks dashboard (see below) | Free |
| GitHub repo "MYFU" | UNKNOWN | UNKNOWN | Must be PRIVATE | Owner checks; create private repo if absent | Free |
| Cloudflare account | VERIFIED (screenshot, 2026-12-20): account is signed in and has a Worker named `myfucf` (workers.dev address `myfucf.myfu-cafe.workers.dev`), version 00b4175b Active, still the default "Hello world" code. | Worker is a placeholder; nothing of MYFU is deployed. | Domain status still unknown. Decide whether to reuse or leave `myfucf`; do not delete it without approval. | Owner checks Websites (domain) and DNS; keep the Worker as is for now | Workers free plan; domain registration is paid, nothing purchased |
| Domain (e.g. myfu.com) | UNKNOWN. Do not assume owned. | UNKNOWN | Confirm ownership | Owner confirms | Paid, yearly |
| Windows PC (C:\MYFU) | UNKNOWN | UNKNOWN | Inspection output needed | Owner runs read-only commands in INFRASTRUCTURE.md | Free |
| Git / Git Bash | UNKNOWN | UNKNOWN | | Inspection | Free |
| VS Code | UNKNOWN | UNKNOWN | | Inspection | Free |
| Node.js LTS / npm | UNKNOWN | UNKNOWN | | Inspection | Free |
| Claude Code | UNKNOWN | UNKNOWN | | Inspection | Check plan |
| PostgreSQL (local) | UNKNOWN | UNKNOWN | Needed for offline server phase, not now | Defer | Free |
| Docker Desktop | UNKNOWN | UNKNOWN | Only if required; heavy on RAM | Defer | Free for small use; verify license |

## Done so far

- 2026-12-20: Foundation schema applied to the Supabase project. Source copy: `supabase/migrations/20261220000001_foundation_schema.sql`.
- Security advisor after migration: 0 errors. 1 INFO (`daily_counters` has RLS and no policies, intentional: only server functions touch it). 2 WARN types about SECURITY DEFINER functions being callable. These are intentional: `complete_sale`, `void_sale`, `adjust_stock`, `clock_in`, `clock_out` check the caller's role inside, and `app_role()` returns nothing for signed-out users. Revisit when moving helpers to a private schema.
- Not yet tested with real signed-in users.

## Decisions waiting on the owner

1. (Done 2026-12-20) Supabase project renamed to `myfu-development`.
2. Confirm GitHub repo, Cloudflare domain, and PC inspection results.
3. Before the real PIN login is built: staff sign-in design (Supabase Auth email+password, or PIN as a quick-switch on trusted devices). Supabase Auth's minimum password length is longer than a 4-digit PIN, so PIN alone is not the primary login.

## First owner account (to do, by the owner)

New sign-ups are always created as `customer`. To make the first owner: create the user in Supabase dashboard (Authentication > Users > Add user), then ask Claude to promote that user to `owner`. Never put the password in chat.

## Roadmap

1. Phase 0: Verify environment and accounts (current).
2. Phase 1: Repo, folder structure, Next.js + TypeScript + Tailwind scaffold, Supabase client.
3. Phase 2: Database schema, migrations, Row Level Security, auth.
4. Phase 3: POS core (menu, orders, payments recorded manually, receipts) against Supabase.
5. Phase 4: Inventory, cash flow, time clock, audit log, owner dashboard.
6. Phase 5: Local server + local PostgreSQL for offline operation, with sync design.
7. Phase 6: Public website and online ordering (customer registration and login).
8. Phase 7: Cloudflare Pages, DNS, Zero Trust for internal apps; production Supabase project; backups.


## v0.1 Website package (2026-12-20)
Built: Next.js 16 site (home, about, menu, login, register, account, POS), Supabase auth + RLS.
Tested by Claude: type-check, lint, production build, page smoke tests (signed-out /pos and /account show no content); DB functions via rolled-back SQL test (customer blocked from selling; cashier sale math 301.50-10%=271.35, stock deducted, oversell blocked, cashier cannot void/adjust; owner void restores stock; owner stock receive; clock in/out; costs hidden from non-owners; nothing persisted).
Bug found and fixed: missing SELECT grants (migration 20261220000002, applied to myfu-development).
NOT tested: live website-to-Supabase connection (sandbox network blocked), real login/email confirmation, real devices, offline mode, owner account (none yet), Cloudflare deploy, domain.
Not built yet: schema expansion, local server/sync, KDS, inventory/production, admin/owner dashboards, PWA, Zero Trust, online ordering.
