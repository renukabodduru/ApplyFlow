import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, getSupabaseServiceRoleKey } from "./config";

export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("Admin client cannot be instantiated in the browser.");
  }
  const { url, isConfigured } = getSupabaseConfig();
  const serviceKey = getSupabaseServiceRoleKey();

  if (!isConfigured || !serviceKey || serviceKey.includes("your-supabase-service-role-key")) {
    throw new Error(
      "Supabase admin credentials are not configured. Set SUPABASE_SERVICE_ROLE_KEY in .env.local."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
