import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { canAccess } from "@/lib/roles";
import PosClient, { type PosProduct, type StoreSettings } from "./PosClient";

export const metadata = { title: "POS · MYFU Café" };

export default async function PosPage() {
  const ctx = await getCurrentProfile();
  if (!ctx) redirect("/login?next=/pos");

  const { user, profile } = ctx;
  const allowed = profile?.active && canAccess(profile.role, "pos");
  if (!allowed) {
    return (
      <div className="max-w-md">
        <h1 className="font-serif text-3xl font-bold text-esp">Not allowed</h1>
        <p className="mt-3 text-mute">
          This area is for cashiers, managers, admins and the owner only. If you should have access, ask the owner to
          update your role.
        </p>
        <Link href="/" className="mt-4 inline-block font-semibold text-brown underline">
          Back to the website
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const [prods, set] = await Promise.all([
    supabase
      .from("products")
      .select("id, code, name, price, icon, track_stock, stock_qty, categories(name)")
      .eq("active", true)
      .order("name"),
    supabase.from("settings").select("store_name, address, receipt_footer").eq("id", 1).maybeSingle(),
  ]);

  type Row = Omit<PosProduct, "category"> & { categories: { name: string } | { name: string }[] | null };
  const products: PosProduct[] = ((prods.data ?? []) as Row[]).map((r) => {
    const cat = Array.isArray(r.categories) ? r.categories[0] : r.categories;
    return { ...r, category: cat?.name ?? "Other" };
  });

  const settings: StoreSettings = (set.data as StoreSettings | null) ?? {
    store_name: "MYFU FOOD AND BEVERAGE STALL",
    address: "City of Calamba, Laguna",
    receipt_footer: "Thank you! Please come again.",
  };

  return (
    <div>
      <h1 className="sr-only">Point of sale</h1>
      {prods.error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
          Could not load products. Check your connection and refresh.
        </p>
      )}
      <PosClient
        products={products}
        settings={settings}
        cashierName={profile?.full_name || user.email || "Cashier"}
      />
    </div>
  );
}
