"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/components/Status";

const NOT_SET =
  "Account creation is not switched on yet. The owner must add the SUPABASE_SECRET_KEY secret in Cloudflare (Settings > Variables and Secrets). Never paste that key in chat.";

async function requireOwner() {
  const ctx = await getCurrentProfile();
  return ctx?.profile?.active && ctx.profile.role === "owner" ? ctx : null;
}

export async function createStaff(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await requireOwner())) return { error: "Only the owner can register staff." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const full_name = String(fd.get("full_name") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const role = String(fd.get("role") ?? "");
  if (!email || !full_name) return { error: "Name and email are required." };
  if (password.length < 8) return { error: "The starting password needs at least 8 characters." };
  if (!["cashier", "kitchen", "manager", "admin"].includes(role)) return { error: "Pick a staff role." };

  const admin = createAdminClient();
  if (!admin) return { error: NOT_SET };
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name },
  });
  if (error || !data.user) return { error: error?.message ?? "Could not create the account." };

  // Role is set through the database function, as the signed-in owner, so it is audited and rule-checked.
  const supabase = await createClient();
  const r = await supabase.rpc("set_staff_role", { p_user_id: data.user.id, p_role: role });
  if (r.error) return { error: "Account created as a customer, but the role could not be set: " + r.error.message };
  revalidatePath("/owner/staff");
  return { message: `${full_name} was registered as ${role}. Give them the starting password in person and ask them to change it.` };
}

export async function resetPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await requireOwner();
  if (!ctx) return { error: "Only the owner can reset passwords." };
  const id = String(fd.get("user_id") ?? "");
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (id === ctx.user.id) return { error: "Change your own password from My password." };
  const admin = createAdminClient();
  if (!admin) return { error: NOT_SET };
  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return { error: error.message };
  const supabase = await createClient();
  await supabase.rpc("audit_staff_action", { p_event: "PASSWORD RESET", p_note: id });
  return { message: "Password changed. Tell the staff member in person." };
}
