export function getSupabaseConfig() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const url = rawUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return {
    url,
    anonKey,
    isConfigured:
      url.length > 0 &&
      anonKey.length > 0 &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase-anon-key"),
  };
}

export function getSupabaseServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY must never be accessed on the client.");
  }
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
}

export function isSupabaseAdminConfigured(): boolean {
  const { isConfigured } = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  return (
    isConfigured &&
    serviceKey.length > 0 &&
    !serviceKey.includes("your-supabase-service-role-key")
  );
}
