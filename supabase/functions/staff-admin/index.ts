// Copy of the deployed Supabase Edge Function `staff-admin` (v4). Creates/resets employee accounts WITHOUT a personal email.
// Uses the service role key that Supabase injects into the function environment; it is never sent to the browser.
import { createClient } from 'npm:@supabase/supabase-js@2';

const DOMAIN = 'staff.myfu.invalid'; // internal login identifier, never a mailbox, no email is ever sent
const H = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info' };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: H });
const STAFF_ROLES = ['cashier', 'kitchen', 'barista', 'baker', 'hr', 'accounting'];
const ROLES = [...STAFF_ROLES, 'manager', 'admin'];

function genPassword() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => a[x % a.length]).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return out({});
  if (req.method !== 'POST') return out({ error: 'method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL')!;
  const svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const authz = req.headers.get('Authorization') || '';
  const uc = createClient(url, anon, { global: { headers: { Authorization: authz } } });
  const { data: u } = await uc.auth.getUser();
  if (!u?.user) return out({ error: 'not signed in' }, 401);
  const admin = createClient(url, svc, { auth: { persistSession: false } });
  const { data: me } = await admin.from('profiles').select('role,active').eq('id', u.user.id).single();
  if (!me?.active || !['owner', 'co_owner', 'admin'].includes(me.role)) return out({ error: 'not allowed' }, 403);

  let b: any;
  try { b = await req.json(); } catch { return out({ error: 'invalid request' }, 400); }
  const audit = (event: string, note: string) => admin.from('audit_log').insert({ user_id: u.user.id, event, note, actor_role: me.role });

  if (b.action === 'create') {
    const username = String(b.username || '').trim().toLowerCase();
    const full = String(b.full_name || '').trim().slice(0, 80);
    const role = String(b.role || '');
    if (!/^[a-z0-9_]{4,20}$/.test(username)) return out({ error: 'Employee ID: 4 to 20 letters, numbers or underscore' }, 400);
    if (full.length < 2) return out({ error: 'Full name required' }, 400);
    if (!ROLES.includes(role)) return out({ error: 'invalid role' }, 400);
    if (me.role === 'admin' && !STAFF_ROLES.includes(role)) return out({ error: 'Only the Owner can create managers or admins' }, 403);
    const { data: dup } = await admin.from('profiles').select('id').eq('username', username).maybeSingle();
    if (dup) return out({ error: 'That Employee ID is already used' }, 409);
    const generated = !b.password;
    const password = b.password ? String(b.password) : genPassword();
    if (password.length < 8) return out({ error: 'Password must be at least 8 characters' }, 400);
    const { data: cu, error: ce } = await admin.auth.admin.createUser({ email: username + '@' + DOMAIN, password, email_confirm: true, user_metadata: { full_name: full } });
    if (ce || !cu?.user) return out({ error: 'Could not create the account' }, 400);
    const { data: eid } = await admin.rpc('next_employee_id');
    const { error: pe } = await admin.from('profiles').update({ username, full_name: full, role, active: true, employee_id: eid, position: String(b.position || '').slice(0, 60), department: String(b.department || '').slice(0, 60) }).eq('id', cu.user.id);
    if (pe) { await admin.auth.admin.deleteUser(cu.user.id); return out({ error: 'Could not save the profile' }, 400); }
    await audit('STAFF_CREATE', username + ' as ' + role);
    return out({ ok: true, employee_id: eid, username, password: generated ? password : undefined });
  }

  if (b.action === 'reset') {
    const { data: t } = await admin.from('profiles').select('id,role,username').eq('id', String(b.user_id || '')).maybeSingle();
    if (!t || t.role === 'customer') return out({ error: 'unknown employee' }, 404);
    if (t.role === 'owner' && u.user.id !== t.id) return out({ error: 'not allowed' }, 403);
    if (t.role === 'co_owner' && me.role !== 'owner' && u.user.id !== t.id) return out({ error: 'only the Owner can reset a co-owner' }, 403);
    if (me.role === 'admin' && !STAFF_ROLES.includes(t.role)) return out({ error: 'not allowed' }, 403);
    const generated = !b.password;
    const password = b.password ? String(b.password) : genPassword();
    if (password.length < 8) return out({ error: 'Password must be at least 8 characters' }, 400);
    const { error } = await admin.auth.admin.updateUserById(t.id, { password });
    if (error) return out({ error: 'Could not reset' }, 400);
    await audit('STAFF_PASSWORD_RESET', t.username || t.id);
    return out({ ok: true, password: generated ? password : undefined });
  }
  return out({ error: 'unknown action' }, 400);
});
