import { createClient } from "@/lib/supabase/server";
import { formatPeso } from "@/lib/format";

export const metadata = { title: "Menu · MYFU Café" };

type Category = { id: string; name: string };
type Item = {
  id: string;
  name: string;
  price: number;
  icon: string;
  track_stock: boolean;
  stock_qty: number;
  category_id: string | null;
  image: string;
};

export default async function MenuPage() {
  let categories: Category[] = [];
  let items: Item[] = [];
  let problem = "";

  try {
    const supabase = await createClient();
    const [c, p] = await Promise.all([
      supabase
        .from("categories")
        .select("id, name")
        .eq("active", true)
        .order("sort_order")
        .order("name"),
      supabase
        .from("products")
        .select("id, name, price, icon, track_stock, stock_qty, category_id, image")
        .eq("active", true)
        .order("name"),
    ]);
    if (c.error || p.error) problem = "The menu could not be loaded right now. Please try again later.";
    categories = (c.data ?? []) as Category[];
    items = (p.data ?? []) as Item[];
  } catch (e) {
    problem =
      e instanceof Error && e.message.startsWith("Missing Supabase settings")
        ? e.message
        : "The menu could not be loaded right now. Please try again later.";
  }

  const uncategorized = items.filter((i) => !i.category_id);

  return (
    <div>
      <h1 className="font-serif text-3xl font-bold text-esp">Menu</h1>
      {problem && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
          {problem}
        </p>
      )}
      {!problem && items.length === 0 && (
        <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-mute">
          The menu has no items yet. The owner can add products from the POS or the database.
        </p>
      )}

      {categories.map((cat) => {
        const list = items.filter((i) => i.category_id === cat.id);
        if (list.length === 0) return null;
        return <Section key={cat.id} title={cat.name} list={list} />;
      })}
      {uncategorized.length > 0 && <Section title="Other" list={uncategorized} />}
    </div>
  );
}

function Section({ title, list }: { title: string; list: Item[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-sm font-bold uppercase tracking-widest text-brown">{title}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((i) => {
          const out = i.track_stock && i.stock_qty <= 0;
          return (
            <li
              key={i.id}
              className={`flex items-center gap-3 rounded-2xl border border-line bg-card p-4 ${out ? "opacity-50" : ""}`}
            >
              {i.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={i.image} alt="" loading="lazy" className="h-20 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="text-3xl" aria-hidden="true">
                  {i.icon}
                </span>
              )}
              <div className="flex-1">
                <p className="font-semibold">{i.name}</p>
                {out && <p className="text-xs font-bold text-bad">Sold out</p>}
              </div>
              <p className="font-bold text-brown">{formatPeso(i.price)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
