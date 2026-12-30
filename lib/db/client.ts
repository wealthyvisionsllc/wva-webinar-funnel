import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { databaseConfig } from "@/lib/runtime-scope";

let adminClient: SupabaseClient | null = null;

export function getAdminDb() {
  if (adminClient) return adminClient;
  const { url, key } = databaseConfig();
  if (!url || !key) {
    throw new Error("Supabase is not configured");
  }
  adminClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}
