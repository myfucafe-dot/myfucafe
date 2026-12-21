"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import type { ActionState } from "@/components/Status";

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getCurrentProfile();
  if (!ctx?.profile?.active || ctx.profile.role !== "owner") return { error: "Only the owner can change products." };

  const id = String(fd.get("id") ?? "");
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const name = String(fd.get("name") ?? "").trim();
  const price = Number(fd.get("price"));
  const cost = Number(fd.get("cost") || 0);
  const category_id = String(fd.get("category_id") ?? "") || null;
  const image = String(fd.get("image") ?? "");
  const track_stock = fd.get("track_stock") === "on";
  const active = fd.get("active") === "on";
  const stock_qty = Math.max(0, Math.floor(Number(fd.get("stock_qty") || 0)));

  if (!code || !name) return { error: "Code and name are required." };
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a valid price." };
  if (!Number.isFinite(cost) || cost < 0) return { error: "Enter a valid cost." };
  if (active && price <= 0) return { error: "Set a price above 0 before turning this item on." };

  const supabase = await createClient();
  let productId = id;
  if (id) {
    const { error } = await supabase.from("products").update({ code, name, price, category_id, image, track_stock, active }).eq("id", id);
    if (error) return { error: error.code === "23505" ? "That code is already used." : error.message };
  } else {
    const { data, error } = await supabase
      .from("products")
      .insert({ code, name, price, category_id, image, track_stock, stock_qty: track_stock ? stock_qty : 0, active })
      .select("id")
      .single();
    if (error) return { error: error.code === "23505" ? "That code is already used." : error.message };
    productId = data.id;
  }
  const c = await supabase.from("product_costs").upsert({ product_id: productId, cost });
  if (c.error) return { error: "Saved, but the cost could not be saved: " + c.error.message };
  await supabase.rpc("audit_staff_action", { p_event: id ? "PRODUCT UPDATE" : "PRODUCT ADD", p_note: `${code} ${price}` });
  revalidatePath("/owner/products");
  revalidatePath("/menu");
  return { message: id ? "Saved." : "Product added." };
}
