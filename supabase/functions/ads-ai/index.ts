// MYFU ads-ai: Owner-only. Drafts promotional captions from the REAL product catalog.
// Reads the AI key from Supabase secrets (GEMINI_API_KEY or ANTHROPIC_API_KEY), never in code.
// Ads are shown ONLY on the MYFU website (Home and Promotions pages). Nothing is posted to Facebook or anywhere else.
// Manual mode: drafts wait for the Owner/Manager. Full automation: drafts go live on the website at once, for a few days.
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = "claude-haiku-5-5";

// AI provider: GEMINI_API_KEY (free tier available) is used if set, otherwise ANTHROPIC_API_KEY. Keys live only in Supabase Secrets.
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest";
const aiKey = () => Deno.env.get("GEMINI_API_KEY") || Deno.env.get("ANTHROPIC_API_KEY");
const aiName = () => Deno.env.get("GEMINI_API_KEY") ? "Gemini" : "Anthropic";
async function askAI(system: string, msgs: { role: string; content: string }[], maxTokens: number): Promise<{ ok: boolean; status?: number; text: string; detail?: string }> {
  if (Deno.env.get("GEMINI_API_KEY")) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": Deno.env.get("GEMINI_API_KEY")!, "content-type": "application/json" },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: msgs.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })), generationConfig: { maxOutputTokens: Math.max(maxTokens * 4, 1500), temperature: 0.4 } }), signal: AbortSignal.timeout(45000) });
    if (!r.ok) return { ok: false, status: r.status, text: "", detail: (await r.text()).slice(0, 200) };
    const j = await r.json();
    return { ok: true, text: ((j.candidates?.[0]?.content?.parts) || []).map((p: any) => p.text || "").join("\n").trim() };
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system, messages: msgs }), signal: AbortSignal.timeout(45000) });
  if (!r.ok) return { ok: false, status: r.status, text: "", detail: (await r.text()).slice(0, 200) };
  const j = await r.json();
  return { ok: true, text: (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n").trim() };
}
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type, apikey, x-client-info", "access-control-allow-methods": "POST, OPTIONS" };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "content-type": "application/json" } });
const BANNED = /(discount|% ?off|\boff\b|free|\bsale\b|promo|buy ?1|bogo|best in|#1|number one|cure|healthy|guarantee|limited stock|giveaway)/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return out({ error: "POST only" }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const u = jwt ? await db.auth.getUser(jwt) : null;
  if (!u || u.error || !u.data.user) return out({ error: "not allowed" }, 401);
  const { data: me } = await db.from("profiles").select("role,active").eq("id", u.data.user.id).maybeSingle();
  if (!me || !me.active || !["owner", "co_owner"].includes(me.role)) return out({ error: "not allowed" }, 403);

  let body: any = {}; try { body = await req.json() } catch (_) {}
  console.log("ads-ai action", body.action);
  const key = aiKey();
  const { data: cfg } = await db.from("ads_settings").select("*").eq("id", 1).maybeSingle();
  const log = (kind: string, ok: boolean, detail: string) => db.from("ai_activity").insert({ kind, ok, detail: detail.slice(0, 500) });

  if (body.action === "status") {
    const [{ data: acts }, { data: ds }] = await Promise.all([
      db.from("ai_activity").select("at,kind,ok,detail").order("id", { ascending: false }).limit(20),
      db.from("ad_drafts").select("status"),
    ]);
    const c: Record<string, number> = {}; (ds || []).forEach((d: any) => c[d.status] = (c[d.status] || 0) + 1);
    const lastOk = (acts || []).find((a: any) => a.ok && a.kind === "generate");
    const lastErr = (acts || []).find((a: any) => !a.ok);
    const lastRun = (acts || []).find((a: any) => a.kind === "generate");
    const ready = !!key && !!cfg?.enabled && !cfg?.paused && !cfg?.emergency_stop;
    return out({
      key_present: !!key, provider: key ? aiName() : null, enabled: !!cfg?.enabled, paused: !!cfg?.paused, emergency_stop: !!cfg?.emergency_stop, mode: cfg?.mode,
      active: ready && !!lastRun && lastRun.ok,
      state: !key ? "blocked: no AI key set (GEMINI_API_KEY or ANTHROPIC_API_KEY)" : cfg?.emergency_stop ? "emergency stop" : cfg?.paused ? "paused" : !cfg?.enabled ? "off" : lastRun ? (lastRun.ok ? "ready, last run succeeded" : "last run failed") : "ready, has not run yet",
      last_success: lastOk?.at || null, last_error: lastErr ? `${lastErr.at}: ${lastErr.detail}` : null,
      next_run: null, scheduler: "Drafts are made when the Owner presses Generate. There is no automatic timer yet.",
      counts: c, website: { note: "Live ads appear on the website Home and Promotions pages until their end date." }, activity: acts || [],
    });
  }

  if (body.action !== "generate") return out({ error: "unknown action" }, 400);
  if (cfg?.emergency_stop) return out({ status: "stopped", reason: "Emergency stop is on" });
  if (cfg?.paused) return out({ status: "paused" });
  if (!cfg?.enabled) return out({ status: "off", reason: "AI advertising is switched off" });
  if (!key) { await log("generate", false, "No AI key is set"); return out({ status: "blocked", reason: "No AI key is set in Supabase Secrets (GEMINI_API_KEY or ANTHROPIC_API_KEY)" }); }

  const [{ data: prods }, { data: recent }] = await Promise.all([
    db.from("products").select("id,code,name,price,track_stock,stock_qty,image").eq("active", true).gt("price", 0).limit(150),
    db.from("ad_drafts").select("product_id").in("status", ["draft", "approved", "published"]).gte("created_at", new Date(Date.now() - 14 * 864e5).toISOString()),
  ]);
  const used = new Set((recent || []).map((r: any) => r.product_id));
  const pool = (prods || []).filter((p: any) => !(p.track_stock && p.stock_qty <= 0) && !used.has(p.id));
  if (!pool.length) { await log("generate", true, "No eligible products (all have recent drafts or are out of stock)"); return out({ status: "none", reason: "No eligible products right now" }); }
  const pick = pool.sort(() => Math.random() - .5).slice(0, 3);
  const byCode = new Map(pick.map((p: any) => [p.code, p]));
  const list = pick.map((p: any) => `${p.code} | ${p.name} | PHP ${Number(p.price).toFixed(2)}`).join("\n");

  const system = `You write short promotional captions shown on the MYFU Café website for MYFU Café (Calamba, Laguna). Output ONLY a JSON array, one object per product: {"code":"","title":"","caption":"","cta":""}.
Rules: use only the products given; use the exact product name; if you mention the price it must be exactly the given price; no discounts, promos, free items, health claims, superlatives or invented facts; no hashtags spam (max 3); caption max 280 characters; cta max 60 characters (e.g. "Order online at MYFU Café"). Style: ${cfg?.caption_style || "friendly"}. Objective: ${cfg?.objective || "make people want to visit or order"}. English or light Taglish.`;
  let text = "";
  try {
    const r = await askAI(system, [{ role: "user", content: "Products:\n" + list }], 900);
    if (!r.ok) { await log("generate", false, `AI provider returned ${r.status}: ${r.detail}`); return out({ status: "error", reason: `AI provider returned ${r.status}` }); }
    text = r.text;
  } catch (e) { const to = String(e).includes("Timeout") || String(e).includes("abort"); await log("generate", false, to ? "AI provider did not answer within 45 seconds" : "AI provider unreachable: " + String(e).slice(0, 150)); return out({ status: "error", reason: to ? "AI provider timed out" : "AI provider unreachable" }); }

  let arr: any[] = []; try { const m = text.match(/\[[\s\S]*\]/); arr = m ? JSON.parse(m[0]) : [] } catch (_) {}
  const rows: any[] = []; const rejected: string[] = [];
  for (const a of arr) {
    const p: any = byCode.get(String(a?.code)); const cap = String(a?.caption || "").trim(), cta = String(a?.cta || "").trim(), title = String(a?.title || "").trim();
    if (!p || !cap || cap.length > 400) { rejected.push("unknown product or bad length"); continue; }
    if (BANNED.test(cap + " " + title + " " + cta)) { rejected.push(`${p.name}: banned claim wording`); continue; }
    const prices = [...cap.matchAll(/(?:₱|PHP|Php|P)\s?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, "")));
    if (prices.some((n) => Math.abs(n - Number(p.price)) > 0.001)) { rejected.push(`${p.name}: wrong price in caption`); continue; }
    const auto = cfg?.mode === "auto";
    const days = cfg?.frequency === "daily" ? 2 : cfg?.frequency === "monthly" ? 14 : 7;
    const ends = new Date(Date.now() + 8 * 3600 * 1000 + days * 864e5).toISOString().slice(0, 10);
    rows.push({ product_id: p.id, product_name: p.name, title: title.slice(0, 120), caption: cap.slice(0, 1000), cta: cta.slice(0, 120), status: auto ? "published" : "draft", published_at: auto ? new Date().toISOString() : null, ends_on: auto ? ends : null, source: "ai", model: aiName() === "Gemini" ? GEMINI_MODEL : MODEL });
  }
  if (!rows.length) { await log("generate", false, "No valid drafts. " + rejected.join("; ")); return out({ status: "error", reason: "The AI output failed the product/price checks", rejected }); }
  const ins = await db.from("ad_drafts").insert(rows);
  if (ins.error) { await log("generate", false, "save failed: " + ins.error.message); return out({ status: "error", reason: "could not save drafts" }); }
  await log("generate", true, `${rows.length} ${cfg?.mode === "auto" ? "ad(s) published on the website" : "draft(s) saved"}` + (rejected.length ? `; ${rejected.length} rejected by checks` : ""));
  return out({ status: "ok", created: rows.length, rejected });
});
