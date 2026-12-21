"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import type { ActionState } from "@/components/Status";

export async function saveStore(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getCurrentProfile();
  if (!ctx?.profile?.active || ctx.profile.role !== "owner") return { error: "Only the owner can change this." };
  const store_name = String(fd.get("store_name") ?? "").trim();
  if (!store_name) return { error: "Store name is required." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({ store_name, address: String(fd.get("address") ?? "").trim(), receipt_footer: String(fd.get("receipt_footer") ?? "").trim() })
    .eq("id", 1);
  if (error) return { error: error.message };
  await supabase.rpc("audit_staff_action", { p_event: "STORE SETTINGS", p_note: store_name });
  revalidatePath("/owner/store");
  return { message: "Saved." };
}
