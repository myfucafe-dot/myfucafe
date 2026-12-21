"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type StaffResult = { error?: string; ok?: boolean };

/** The database function decides who may do what; errors are shown as-is. */
export async function changeRole(_: StaffResult, formData: FormData): Promise<StaffResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_staff_role", {
    p_user_id: String(formData.get("user_id")),
    p_role: String(formData.get("role")),
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/staff");
  return { ok: true };
}

export async function changeActive(_: StaffResult, formData: FormData): Promise<StaffResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_staff_active", {
    p_user_id: String(formData.get("user_id")),
    p_active: formData.get("active") === "true",
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/staff");
  return { ok: true };
}
