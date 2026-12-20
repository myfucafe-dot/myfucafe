"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatPeso, toCentavos } from "@/lib/format";

export type PosProduct = {
  id: string;
  code: string;
  name: string;
  price: number;
  icon: string;
  track_stock: boolean;
  stock_qty: number;
  category: string;
};

export type StoreSettings = { store_name: string; address: string; receipt_footer: string };

type SaleItem = { name: string; unit_price: number; qty: number; line_total: number };
type SaleRow = {
  receipt_no: string;
  queue_no: number;
  order_type: string;
  created_at: string;
  subtotal: number;
  discount_pct: number;
  discount_amount: number;
  total: number;
  payment_method: string;
  amount_received: number;
  change_given: number;
  table_name: string;
  remarks: string;
  sale_items: SaleItem[];
};

const W = 32;
const center = (t: string) => (t.length >= W ? t : " ".repeat(Math.floor((W - t.length) / 2)) + t);
const rule = "-".repeat(W);
const row = (a: string, b: string) => a.slice(0, Math.max(1, W - b.length - 1)).padEnd(W - b.length) + b;
const n2 = (v: number) => Number(v).toFixed(2);

function receiptText(s: SaleRow, cfg: StoreSettings, cashier: string): string {
  const when = new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(s.created_at));

  const out: string[] = [
    center(cfg.store_name),
    center(cfg.address),
    rule,
    `Receipt: ${s.receipt_no}`,
    `Queue #${s.queue_no}   ${s.order_type}`,
    when,
    `Cashier: ${cashier}`,
  ];
  if (s.table_name) out.push(`Table/Name: ${s.table_name}`);
  out.push(rule);
  for (const l of s.sale_items) {
    out.push(l.name);
    out.push(row(`  ${l.qty} x ${n2(l.unit_price)}`, n2(l.line_total)));
  }
  out.push(rule, row("Subtotal", n2(s.subtotal)));
  if (Number(s.discount_amount) > 0) out.push(row(`Discount ${Number(s.discount_pct)}%`, `-${n2(s.discount_amount)}`));
  out.push(row("TOTAL", n2(s.total)), row(s.payment_method, n2(s.amount_received)), row("Change", n2(s.change_given)));
  if (s.remarks) out.push(`Note: ${s.remarks}`);
  out.push(rule, center(cfg.receipt_footer), center("Sales Receipt - not an official BIR receipt"));
  return out.join("\n");
}

const field =
  "mt-1 w-full rounded-lg border-2 border-line bg-ivory px-3 py-2 text-base outline-none focus:border-brown";
const lbl = "mt-3 block text-xs font-bold uppercase tracking-wide text-mute";

export default function PosClient({
  products,
  settings,
  cashierName,
}: {
  products: PosProduct[];
  settings: StoreSettings;
  cashierName: string;
}) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [discount, setDiscount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [orderType, setOrderType] = useState("DINE-IN");
  const [received, setReceived] = useState("");
  const [table, setTable] = useState("");
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);

  const byCode = useMemo(() => new Map(products.map((p) => [p.code, p])), [products]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((p) => p.category))).sort()],
    [products],
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        (!q || `${p.name} ${p.code}`.toLowerCase().includes(q)),
    );
  }, [products, category, query]);

  const lines = Object.entries(cart).flatMap(([code, qty]) => {
    const p = byCode.get(code);
    return p ? [{ p, qty }] : [];
  });

  // Previews use whole centavos. The database recalculates everything when the sale is saved.
  const subC = lines.reduce((a, l) => a + toCentavos(l.p.price) * l.qty, 0);
  const pct = Math.min(100, Math.max(0, Number(discount) || 0));
  const discC = Math.round((subC * pct) / 100);
  const totalC = subC - discC;
  const cash = method === "CASH";
  const receivedC = cash ? toCentavos(received) : totalC;
  const changeC = receivedC - totalC;
  const canCharge = lines.length > 0 && receivedC >= totalC && !busy;

  function add(p: PosProduct) {
    setError("");
    const have = cart[p.code] ?? 0;
    if (p.track_stock && have + 1 > p.stock_qty) {
      setError(`Only ${p.stock_qty} ${p.name} in stock.`);
      return;
    }
    setCart({ ...cart, [p.code]: have + 1 });
  }

  function remove(code: string) {
    const next = { ...cart };
    if ((next[code] ?? 0) <= 1) delete next[code];
    else next[code] -= 1;
    setCart(next);
  }

  async function charge() {
    setBusy(true);
    setError("");
    const supabase = createClient();

    const { data: saleId, error: rpcError } = await supabase.rpc("complete_sale", {
      p_items: lines.map((l) => ({ code: l.p.code, qty: l.qty })),
      p_discount_pct: pct,
      p_method: method,
      p_received: receivedC / 100,
      p_order_type: orderType,
      p_table: table.trim(),
      p_remarks: remarks.trim(),
    });

    if (rpcError || !saleId) {
      setError(rpcError?.message ?? "The sale could not be saved. Nothing was charged.");
      setBusy(false);
      return;
    }

    const { data: sale, error: readError } = await supabase
      .from("sales")
      .select("*, sale_items(*)")
      .eq("id", saleId)
      .single();

    setCart({});
    setDiscount("");
    setReceived("");
    setTable("");
    setRemarks("");
    setBusy(false);
    router.refresh(); // reload stock numbers

    if (readError || !sale) {
      setError("The sale was saved, but the receipt could not be loaded. Find it in the sales list.");
      return;
    }
    setReceipt(receiptText(sale as SaleRow, settings, cashierName));
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <section>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search item or code"
          aria-label="Search item or code"
          className={field}
        />
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`cursor-pointer whitespace-nowrap rounded-full border-2 px-4 py-1.5 text-sm ${
                c === category ? "border-esp bg-esp text-ivory" : "border-line bg-card"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {products.length === 0 ? (
          <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-mute">
            No products yet. Add products in the database (see the README) and refresh.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visible.map((p) => {
              const out = p.track_stock && p.stock_qty <= 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={out}
                  onClick={() => add(p)}
                  className="flex min-h-24 cursor-pointer flex-col justify-between rounded-2xl border-2 border-line bg-card p-3 text-left active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {p.icon}
                  </span>
                  <span className="text-sm font-semibold">{p.name}</span>
                  <span className="font-bold text-brown">
                    {formatPeso(p.price)}
                    {p.track_stock && (
                      <span className="ml-1 text-xs font-normal text-mute">· {p.stock_qty} left</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <aside className="h-fit rounded-2xl border border-line bg-card p-4 lg:sticky lg:top-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-brown">Current order</h2>

        {lines.length === 0 ? (
          <p className="py-6 text-center text-mute">Tap an item to start an order.</p>
        ) : (
          <ul className="mt-2 divide-y divide-dashed divide-line">
            {lines.map(({ p, qty }) => (
              <li key={p.code} className="flex items-center gap-2 py-2">
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-mute">{formatPeso(p.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(p.code)}
                  aria-label={`Remove one ${p.name}`}
                  className="h-8 w-8 cursor-pointer rounded-lg border-2 border-line"
                >
                  −
                </button>
                <span className="w-6 text-center font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => add(p)}
                  aria-label={`Add one ${p.name}`}
                  className="h-8 w-8 cursor-pointer rounded-lg border-2 border-line"
                >
                  +
                </button>
                <span className="w-20 text-right font-semibold">{formatPeso((toCentavos(p.price) * qty) / 100)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={lbl} htmlFor="disc">
              Discount %
            </label>
            <input
              id="disc"
              inputMode="decimal"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="0"
              className={field}
            />
          </div>
          <div>
            <label className={lbl} htmlFor="otype">
              Order type
            </label>
            <select id="otype" value={orderType} onChange={(e) => setOrderType(e.target.value)} className={field}>
              <option>DINE-IN</option>
              <option>TAKE-OUT</option>
              <option>PICK-UP</option>
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-1 text-sm">
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPeso(subC / 100)}</span>
          </p>
          <p className="flex justify-between">
            <span>Discount</span>
            <span>−{formatPeso(discC / 100)}</span>
          </p>
          <p className="flex justify-between border-t-2 border-esp pt-2 font-serif text-2xl font-bold text-esp">
            <span>Total</span>
            <span>{formatPeso(totalC / 100)}</span>
          </p>
        </div>

        <label className={lbl} htmlFor="method">
          Payment method
        </label>
        <select id="method" value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
          <option value="CASH">CASH</option>
          <option value="GCASH">GCASH (confirm on phone first)</option>
          <option value="CARD">CARD (confirm on terminal first)</option>
        </select>

        {cash ? (
          <>
            <label className={lbl} htmlFor="recv">
              Amount received
            </label>
            <input
              id="recv"
              inputMode="decimal"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
              className={field}
            />
            <p className="mt-2 flex justify-between text-sm">
              <span>Change</span>
              <b>{formatPeso(Math.max(0, changeC) / 100)}</b>
            </p>
          </>
        ) : (
          <p className="mt-2 text-xs text-mute">
            GCash and card are recorded by the cashier after payment is confirmed. This system does not
            connect to a payment provider.
          </p>
        )}

        <label className={lbl} htmlFor="tbl">
          Table / customer name
        </label>
        <input id="tbl" value={table} onChange={(e) => setTable(e.target.value)} className={field} />
        <label className={lbl} htmlFor="rem">
          Remarks
        </label>
        <input id="rem" value={remarks} onChange={(e) => setRemarks(e.target.value)} className={field} />

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
            {error}
          </p>
        )}

        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            onClick={() => {
              setCart({});
              setDiscount("");
              setError("");
            }}
            disabled={lines.length === 0}
            className="cursor-pointer rounded-xl border-2 border-brown px-4 py-3 font-semibold text-brown disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={charge}
            disabled={!canCharge}
            className="cursor-pointer rounded-xl bg-ok px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Saving…" : `Charge ${formatPeso(totalC / 100)}`}
          </button>
        </div>
      </aside>

      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-sm overflow-auto rounded-2xl bg-card p-5">
            <h2 className="font-serif text-2xl font-bold text-esp">Receipt</h2>
            <pre
              id="receipt"
              className="mt-3 overflow-x-auto whitespace-pre rounded-lg border border-dashed border-gray-400 bg-white p-3 font-mono text-[12.5px] leading-snug text-black"
            >
              {receipt}
            </pre>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="cursor-pointer rounded-xl border-2 border-brown px-3 py-2 font-semibold text-brown"
              >
                Print
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(receipt);
                  } catch {
                    setError("Copy is not allowed here. Select the text and copy it.");
                  }
                }}
                className="cursor-pointer rounded-xl border-2 border-brown px-3 py-2 font-semibold text-brown"
              >
                Copy
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="cursor-pointer rounded-xl bg-brown px-3 py-2 font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
