import { createClient } from "npm:@supabase/supabase-js@2";

// Asks PayMongo directly whether an order's checkout has been paid, then records it through the
// same service-role-only SQL function the webhook uses (idempotent, amount-checked).
// Does not depend on the webhook arriving. Accepts only the order token; the result always comes from PayMongo.
const SK = Deno.env.get("PAYMONGO_SECRET_KEY");
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return j({ error: "Method not allowed" }, 405);
  if (!SK) return j({ error: "not_configured" }, 503);
  let body: any;
  try { body = await req.json(); } catch { return j({ error: "Bad request" }, 400); }
  const token = String(body?.token || "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) return j({ error: "Bad request" }, 400);

  const { data: o } = await db.from("orders").select("id,payment_status").eq("token", token).maybeSingle();
  if (!o) return j({ error: "Order not found" }, 404);
  if (o.payment_status === "paid") return j({ status: "paid" });

  const { data: att } = await db.from("payment_attempts").select("checkout_id,created_at").eq("order_id", o.id).order("created_at", { ascending: false }).limit(3);
  const recent = (att || []).filter((a) => Date.now() - new Date(a.created_at).getTime() < 48 * 3600e3);
  if (!recent.length) return j({ status: "no_attempt" });

  for (const a of recent) {
    const r = await fetch("https://api.paymongo.com/v1/checkout_sessions/" + encodeURIComponent(a.checkout_id), { headers: { accept: "application/json", authorization: "Basic " + btoa(SK + ":") } });
    if (!r.ok) { console.error("verify fetch", r.status); continue; }
    const cs = (await r.json())?.data;
    const pay = (cs?.attributes?.payments || []).find((p: any) => p?.attributes?.status === "paid");
    if (!pay) continue;
    const amount = Number(pay.attributes.amount) / 100;
    const method = String(pay.attributes?.source?.type || "gcash");
    const { data, error } = await db.rpc("apply_online_payment", { p_checkout: a.checkout_id, p_payment: String(pay.id || ""), p_amount: amount, p_method: method, p_event: "verify_" + String(pay.id || a.checkout_id) });
    if (error) { console.error("apply", error.message); return j({ error: "server" }, 500); }
    return j({ status: (data === "paid" || data === "already_paid" || data === "duplicate") ? "paid" : String(data) });
  }
  return j({ status: "pending" });
});
