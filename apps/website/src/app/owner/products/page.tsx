import Link from "next/link";
import NotAllowed from "@/components/NotAllowed";
import { requireArea } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import { formatPeso } from "@/lib/format";
import ProductForm, { type Cat, type ProductRow } from "./ProductForm";

export const metadata = { title: "Products · MYFU Café" };

export default async function ProductsPage() {
  const { allowed } = await requireArea("owner", "/owner/products");
  if (!allowed) return <NotAllowed who="the owner" />;

  const supabase = await createClient();
  const [p, c, k] = await Promise.all([
    supabase.from("products").select("id, code, name, price, image, track_stock, stock_qty, active, category_id").order("name"),
    supabase.from("categories").select("id, name").order("sort_order").order("name"),
    supabase.from("product_costs").select("product_id, cost"),
  ]);
  const costs = new Map(((k.data ?? []) as { product_id: string; cost: number }[]).map((r) => [r.product_id, Number(r.cost)]));
  const cats = (c.data ?? []) as Cat[];
  const rows = ((p.data ?? []) as Omit<ProductRow, "cost">[]).map((r) => ({ ...r, price: Number(r.price), cost: costs.get(r.id) ?? 0 }));

  return (
    <div className="max-w-3xl">
      <Link href="/owner" className="text-sm font-semibold text-brown underline">← Owner settings</Link>
      <h1 className="mt-2 font-serif text-3xl font-bold text-esp">Products and prices</h1>
      {(p.error || c.error) && <p role="alert" className="mt-3 text-sm text-bad">Could not load everything. Refresh the page.</p>}

      <details className="mt-5 rounded-2xl border border-line bg-card p-4" open={rows.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Add a product</summary>
        <ProductForm cats={cats} />
      </details>

      <ul className="mt-5 space-y-3">
        {rows.map((r) => (
          <li key={r.id}>
            <details className="rounded-2xl border border-line bg-card p-4">
              <summary className="flex cursor-pointer items-center gap-3">
                {r.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image} alt="" className="h-12 w-10 rounded-md object-cover" />
                ) : (
                  <span className="h-12 w-10 rounded-md bg-cream" />
                )}
                <span className="flex-1">
                  <span className="block font-semibold">{r.name}</span>
                  <span className="block text-xs text-mute">{r.code} · {r.price > 0 ? formatPeso(r.price) : "no price yet"}</span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${r.active ? "bg-green-50 text-ok" : "bg-cream text-mute"}`}>
                  {r.active ? "On menu" : "Off"}
                </span>
              </summary>
              <div className="mt-3 border-t border-line pt-1">
                <ProductForm p={r} cats={cats} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
