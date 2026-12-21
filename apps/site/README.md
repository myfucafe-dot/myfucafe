# MYFU CAFÉ website + staff console

Deploy from this folder (Git Bash):

    npx wrangler secret put SUPABASE_URL      # paste https://mprkveuensckimrldire.supabase.co
    npx wrangler deploy

Note: name is "myfucafe" -> this REPLACES the current Next.js site.
Rollback: Cloudflare dashboard > Workers > myfucafe > Deployments > pick the previous version > Rollback.
Do not put the service_role key anywhere. Only the public publishable key is in index.html.

## Deploy (automatic)
The Cloudflare Worker `myfucafe` builds from this folder (root directory `apps/site`, no build command, deploy command `npx wrangler deploy`) on every push to `main`.
The `SUPABASE_URL` secret lives in Cloudflare (Settings > Variables and Secrets). It is never in Git.
`public/vendor/supabase-*.js` is a pinned local copy of supabase-js (MIT), so the site loads no third-party scripts.
Security headers are in `public/_headers` (static pages) and `src/worker.js` (API proxy).
The older Next.js version is kept in `apps/website` for reference only and is not deployed.
