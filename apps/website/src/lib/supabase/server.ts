import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/** Supabase client for server components, server actions and route handlers. */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component, where cookies cannot be written.
          // Safe to ignore: the proxy refreshes the session on every request.
        }
      },
    },
  });
}

export type Role = "owner" | "cashier" | "kitchen" | "customer";

/** The signed-in user and their profile row, or null if signed out. */
export async function getCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("full_name, username, role, active")
    .eq("id", user.id)
    .maybeSingle();

  const profile = data as {
    full_name: string;
    username: string | null;
    role: Role;
    active: boolean;
  } | null;

  return { user, profile };
}
