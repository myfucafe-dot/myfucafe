import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/supabase/server";
import { canAccess, type Area } from "@/lib/roles";

/** Signed-out visitors go to login. Signed-in users without the role get allowed=false. */
export async function requireArea(area: Area, path: string) {
  const ctx = await getCurrentProfile();
  if (!ctx) redirect(`/login?next=${path}`);
  const role = ctx.profile?.active ? ctx.profile.role : null;
  return { ctx, role, allowed: canAccess(role, area) };
}
