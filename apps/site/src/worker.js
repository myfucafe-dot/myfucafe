// MYFU CAFE - serves the static site and proxies /api/* to Supabase
// so the browser never sees the Supabase project URL.
// Set once:  npx wrangler secret put SUPABASE_URL   (value: https://<ref>.supabase.co)
const ALLOW = ['/rest/v1/', '/auth/v1/', '/functions/v1/staff-admin', '/functions/v1/create-payment', '/functions/v1/verify-payment', '/functions/v1/support-ai', '/functions/v1/ads-ai'];
const PASS = ['apikey','authorization','content-type','prefer','accept','accept-profile','content-profile','range','x-client-info'];

// Security headers for every page and asset. 'unsafe-inline' is still needed for scripts because the
// app uses inline handlers; remove it when those are moved to addEventListener.
const SECURITY = {
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(self), microphone=(), geolocation=(), payment=()',
  'strict-transport-security': 'max-age=31536000',
};
function secure(res) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY)) r.headers.set(k, v);
  return r;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      const path = url.pathname.slice(4);
      // The payment link function only accepts POST; the webhook is never exposed here (PayMongo calls Supabase directly).
      if ((path.startsWith('/functions/v1/create-payment') || path.startsWith('/functions/v1/verify-payment') || path.startsWith('/functions/v1/support-ai') || path.startsWith('/functions/v1/ads-ai')) && req.method !== 'POST') {
        return secure(new Response('Not found', { status: 404 }));
      }
      if (!ALLOW.some(p => path.startsWith(p)) || !env.SUPABASE_URL) {
        return secure(new Response('Not found', { status: 404 }));
      }
      const h = new Headers();
      for (const k of PASS) { const v = req.headers.get(k); if (v) h.set(k, v); }
      const r = await fetch(env.SUPABASE_URL + path + url.search, {
        method: req.method, headers: h,
        body: ['GET','HEAD'].includes(req.method) ? undefined : req.body,
      });
      const out = new Headers();
      for (const k of ['content-type','content-range','content-profile']) { const v = r.headers.get(k); if (v) out.set(k, v); }
      out.set('cache-control', 'no-store');
      return secure(new Response(r.body, { status: r.status, headers: out }));
    }
    return secure(await env.ASSETS.fetch(req));
  },
};
