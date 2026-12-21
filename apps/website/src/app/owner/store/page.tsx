import Link from "next/link";
import NotAllowed from "@/components/NotAllowed";
import { requireArea } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";
import StoreForm from "./StoreForm";

export const metadata = { title: "Store details · MYFU Café" };

export default async function StorePage() {
  const { allowed } = await requireArea("owner", "/owner/store");
  if (!allowed) return <NotAllowed who="the owner" />;
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("store_name, address, receipt_footer").eq("id", 1).maybeSingle();
  return (
    <div>
      <Link href="/owner" className="text-sm font-semibold text-brown underline">← Owner settings</Link>
      <h1 className="mb-4 mt-2 font-serif text-3xl font-bold text-esp">Store details</h1>
      <StoreForm s={(data as { store_name: string; address: string; receipt_footer: string } | null) ?? { store_name: "", address: "", receipt_footer: "" }} />
    </div>
  );
}
