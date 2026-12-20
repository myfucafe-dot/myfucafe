# MYFU Café — Infrastructure

No secrets belong in this file.

## Target architecture

- Cloud: Supabase (Postgres + Auth) for online ordering, owner reporting, and customer accounts.
- Public website: Next.js on Cloudflare Pages (or similar free option), at myfu.com and www.myfu.com. Needs a domain the owner controls.
- Internal apps (pos., admin., owner., kitchen.): private. Protect with Cloudflare Zero Trust Access and individual logins. Do not expose the local POS database or backend to the internet.
- In-café: Windows PC runs a local backend + local PostgreSQL. iPads and Android tablets reach it over café Wi-Fi, so selling works with no internet.
- Cloudflare DNS, Tunnel, and VPN are different tools: DNS maps names, Tunnel publishes a service without opening ports, VPN joins devices to a private network. Final choice is made in the Cloudflare phase.

## Key design risk

Two databases (local + Supabase) need synchronization. Decide early which is the source of truth for in-store sales (proposal: local PostgreSQL), and keep online orders as a separate stream. Sync is designed in Phase 5, not improvised.

## Supabase facts (verified 2026-12-20)

- Organization: "myfu-cafe."
- One project: ref `mprkveuensckimrldire`, name "myfucafe-dot's Project", region ap-northeast-1 (Tokyo), Postgres 17, healthy.
- Empty: no tables, no migrations, no security advisories.
- Region cannot be changed after creation. Singapore was preferred; Tokyo is a workable alternative but adds latency from the Philippines.

## Free-tier cautions (verify current limits at supabase.com/pricing before relying on them)

- Free projects may be paused after a period of inactivity.
- Free plans have limited database size and limited backup/recovery options. Plan a paid production project with proper backups before taking real customers.
- Keep development and production in separate projects.

## Read-only PC inspection commands (Git Bash)

These only print information:

```bash
git --version
git config --global user.name
git config --global user.email
node -v
npm -v
code --version
claude --version
psql --version
docker --version
systeminfo | grep -iE "OS Name|OS Version|Total Physical Memory"
ls /c/MYFU
cd /c/MYFU && git status && git remote -v
```

Never paste keys, passwords, or .env contents back into chat.

## Dashboard checks (look only)

- GitHub: does a repository named MYFU exist? Is it private?
- Cloudflare: is a domain listed under Websites? Any DNS records, Pages projects, Workers, or Zero Trust apps already present?

## Security rules

- Service-role key: server-side only, never in frontend code or Git.
- Staff PINs must be verified server-side with rate limiting and lockout, not hashed in the browser.
- Row Level Security enabled on every table.
