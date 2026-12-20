# MYFU Café — Environment Inspection Report (Part 21)

Date: 2026-12-20. Legend: **VERIFIED** = seen directly (tool result or screenshot). **OWNER-STATED** = owner said so, not checked. **UNKNOWN** = not yet checked. **PROPOSAL** = recommendation, not a fact.

Limits of this inspection: Claude (in the chat) cannot read the owner's PC, GitHub, or Cloudflare. Only Supabase was queried directly. Everything about the PC comes from owner screenshots.

---

## A. Development environment

| Item | Status | Evidence / note |
|---|---|---|
| Windows | OWNER-STATED Windows PC. Exact version UNKNOWN | Screenshots show a Windows desktop |
| RAM | OWNER-STATED 16 GB | Enough for VS Code, Node, Next.js, local PostgreSQL. Docker Desktop is heavy; defer it |
| Disk space, network | UNKNOWN | Not checked |
| VS Code | VERIFIED installed and running; installer `VSCodeUserSetup-x64-1.151.1` in Downloads | Was running **as Administrator** (title bar). Recommend normal user |
| GitHub Desktop | Likely installed (installer in Downloads; repo folder is under `Documents\GitHub`, GitHub Desktop's default location). Not confirmed directly | |
| Git for Windows | **Installer downloaded (`Git-2.56.1.2-64-bit`), but `git` was "not recognized" in the VS Code PowerShell terminal at 3:25 PM** | Either not installed yet or VS Code needs a full restart |
| Git Bash | UNKNOWN (comes with Git for Windows) | Owner said they have it; not verified |
| Node.js / npm | UNKNOWN | Not checked |
| Claude Code | OWNER-STATED paid subscription. Install status UNKNOWN | See next-actions: native installer, no admin needed |
| PostgreSQL / Docker / Python | UNKNOWN | Not needed until the local-server phase |
| `C:\MYFU` | UNKNOWN | Not inspected |

Claude Code requirements (from official docs, https://code.claude.com/docs/en/setup): Windows 10 1809+, 4 GB+ RAM, internet, a Pro/Max/Team/Enterprise/Console account (the free claude.ai plan does not include it). Node.js is not required for the native installer. Git for Windows is recommended.

## B. GitHub

- VERIFIED (screenshot): a local folder `C:\Users\Administrator\Documents\GitHub\myfucf`, branch `main`, one file `README.md` containing `# myfucafe`. Last commit by `cloudflare[bot]`. So Cloudflare created this repo when the Worker `myfucf` was connected to Git.
- UNKNOWN: repo name on GitHub, whether it is Private, remote URL (the check was blocked because Git was not available).
- UNKNOWN: whether a repo named `MYFU` exists. `C:\MYFU` not inspected.
- PROPOSAL: create a separate **private** repo `MYFU` for the real project. Keep `myfucf` as the Worker placeholder. Branches: `main`, `develop`, `feature/*`, `hotfix/*`. Commit style: `type: short description` (feat, fix, docs, chore, db).

## C. Supabase (VERIFIED by direct query, 2026-12-20)

- Organization `myfu-cafe.` on the **free** plan. One project, `myfu-development`, ref `mprkveuensckimrldire`, region ap-northeast-1 (Tokyo), Postgres 17, ACTIVE_HEALTHY.
- Tokyo chosen by the owner over a new Singapore project. Region cannot be changed later.
- Migration `foundation_schema` applied: 13 tables, RLS on all, server functions for sales, voids, stock adjustments, time clock. Security advisor: no errors. Not yet tested with real signed-in users.
- Authentication plan (PROPOSAL): Supabase Auth with email and password for staff and customers; roles stored in `profiles`; new sign-ups are always `customer`; owner grants staff roles. PIN is a quick-switch on trusted devices only, because Supabase's minimum password length is longer than a short PIN.
- **Schema gap vs the Master Directive:** the current schema is a starter. Still to add: employees/roles/permissions, attendance and payroll, customers and addresses, product variants/modifiers/images, ingredients/recipes/production batches/wastage, suppliers/purchase orders/goods receipts, orders vs transactions vs payments, refunds, cashier sessions, daily closings, sync tables, notifications, security events and device authorizations. These come in later migrations, phase by phase.
- Env naming: the directive uses `SUPABASE_SECRET_KEY`; `.env.example` currently says `SUPABASE_SERVICE_ROLE_KEY`. PROPOSAL: rename to match the directive. Never in browser code.
- Free-tier cautions: verify current limits before production (database size, inactivity pausing, backups). Plan a separate paid production project.

## D. Cloudflare

- VERIFIED (screenshot): signed in; a Worker `myfucf` exists (`myfucf.myfu-cafe.workers.dev`), version `00b4175b` Active, default "Hello world" code.
- UNKNOWN: registered domain, DNS records, nameservers, SSL/TLS settings, tunnels, Zero Trust apps. An existing account does not mean a domain is owned.
- PROPOSAL (not enabled; needs approval):
  - Public site: Cloudflare Pages or Workers. Next.js needs an adapter; server-side features have limits to be checked before choosing.
  - Internal apps (`pos`, `admin`, `owner`, `kitchen`): never public. In the café they are served by the local server over the LAN. Remote owner access later through Cloudflare Zero Trust (identity-based) or Tunnel. Never expose the local PostgreSQL.
  - Zero Trust, Tunnel, WireGuard are different tools: DNS maps names; Tunnel publishes a service without opening ports; Zero Trust adds identity checks; WireGuard/VPN joins devices to a private network. Final choice at the security phase.

## E. Microsoft 365

PROPOSAL: Office is for reporting, not the database. MYFU exports XLSX, CSV, PDF (DOCX later) from PostgreSQL data, using established libraries, and can import CSV/XLSX for inventory and supplier lists after validation. No Microsoft Graph or paid API without approval. MYFU must work without Office.

## F. Architecture (PROPOSAL)

```
Customers (phone/PC) ──HTTPS──> Public website ──> Supabase (cloud)
                                                     ▲   │
                                      sync (idempotent, UUID events)
                                                     │   ▼
Café LAN (Wi-Fi):  Windows PC = local server (PostgreSQL + local API + sync worker)
   ├─ Windows POS      ├─ iPad / Android POS      └─ Kitchen display
Owner remote access: Cloudflare Zero Trust / VPN (later, needs approval)
```

Data ownership rules (to be finalized in the sync phase): in-store sales, cashier sessions, stock movements are created on the local server (authoritative there). Customer accounts and online orders are created in the cloud and pulled to the local server. Money, stock, and refunds are never last-write-wins; they are append-only events with UUIDs, acknowledgements, retries with idempotency keys, and conflict logs. Money uses NUMERIC; time stored in UTC, shown as Asia/Manila.

Security boundaries: customers cannot reach internal apps; every privileged action is checked on the server and by RLS, not only in the browser.

## G. Cost

- Free now: VS Code, Git, GitHub Desktop, Node.js, Supabase free plan, Cloudflare free plan (Workers).
- Possible later: domain registration (yearly); Supabase paid plan for production (backups, no pausing); Microsoft 365 subscription (owner's choice); Cloudflare paid features (none enabled).
- Needs owner approval before any spend or activation.

## H. Next actions

1. Install/verify Git, restart VS Code normally (not as administrator), run `git --version`.
2. Install Node.js LTS from https://nodejs.org, verify `node -v` and `npm -v`.
3. Create `C:\MYFU` and copy the foundation files into it.
4. Create the first owner user in Supabase (owner enters the password, never in chat). Claude promotes it to `owner`.
5. Create private GitHub repo `MYFU`, connect `C:\MYFU`, check `git status` before the first push.
6. Install Claude Code natively (PowerShell: `irm https://claude.ai/install.ps1 | iex`; no admin needed), run `claude --version`, sign in with the account that has the subscription. Use it inside `C:\MYFU` for local steps.
7. Owner confirms whether a domain exists in Cloudflare.
8. Then Phase 6 (project foundation) and Phase 7 (public website), one phase at a time, each tested and documented before the next.

Approvals required before: any purchase, public deployment, DNS change, deletion, or irreversible database change.
