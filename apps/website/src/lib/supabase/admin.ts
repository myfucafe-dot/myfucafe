import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Server-only client that uses the Supabase SECRET key. It can bypass Row Level Security,
 * so it is used ONLY for account creation and password resets in owner server actions,
 * after the caller has been verified as the owner. It must never be imported by a client
 * component and the key must never be a NEXT_PUBLIC_ variable or be committed to Git.
 * Returns null when the secret is not configured.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
