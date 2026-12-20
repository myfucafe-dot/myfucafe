# MYFU Café — Website Package v0.1

Next.js website + POS (basic) na nakakabit sa Supabase (`myfu-development`).
**Ito ay DEVELOPMENT version. Hindi pa ito naka-deploy sa public.**

## Laman
- `apps/website` — ang website (menu, login, register, account, POS)
- `supabase/migrations` — mga SQL na naka-apply na sa dev project (para sa record)
- `supabase/seed/dev_sample_menu.sql` — SAMPLE menu, para sa DEV lang (hindi pa nari-run)
- `docs` — status, infrastructure, environment report

## Kailangan muna (isang beses)
1. **Git** (https://git-scm.com) — i-restart ang VS Code pagkatapos
2. **Node.js LTS** (https://nodejs.org)
3. I-check sa PowerShell: `git --version` at `node --version`

## Paano patakbuhin (Windows)
1. I-extract ang zip sa `C:\MYFU`
2. Buksan ang PowerShell:
   ```
   cd C:\MYFU\apps\website
   copy .env.example .env.local
   notepad .env.local
   ```
3. Ilagay sa `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL=https://mprkveuensckimrldire.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` ang publishable key (nagsisimula sa `sb_publishable_`; public-safe)
   - **Huwag** maglagay ng secret/service-role key dito. Kailanman.
4. ```
   npm install
   npm run dev
   ```
5. Buksan: http://localhost:3000

## Unang owner account
1. Supabase dashboard → Authentication → Users → **Add user** (Auto Confirm). Ikaw mismo ang mag-type ng password — huwag ipadala sa chat.
2. Sabihin kay Claude ang email para i-promote sa `owner` (o i-run sa SQL editor: `update public.profiles set role='owner' where id = '<user id>';`).
3. Mag-login sa /login, tapos buksan ang /pos.

## Sample menu (dev lang)
Supabase → SQL Editor → i-paste ang `supabase/seed/dev_sample_menu.sql` → Run. Huwag gamitin sa production.

## Seguridad
- Walang `.env` sa package. Huwag i-commit ang `.env.local`.
- Lahat ng benta/stock/void/clock ay dumadaan sa server-side functions; RLS ang nagbabantay.
- Bago mag-push sa GitHub: `git status` muna, tiyaking walang `.env*`.
