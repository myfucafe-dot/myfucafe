"use server";

import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/components/Status";

export async function changePassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const pw = String(formData.get("password") ?? "");
  const again = String(formData.get("again") ?? "");
  if (pw.length < 8) return { error: "Use at least 8 characters." };
  if (pw !== again) return { error: "The two passwords do not match." };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Please log in again." };
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) return { error: error.message };
  return { message: "Password changed." };
}
