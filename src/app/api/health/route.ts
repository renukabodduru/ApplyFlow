import { NextResponse } from "next/server";
import { getSupabaseConfig, isSupabaseAdminConfigured } from "@/lib/supabase/config";

export async function GET() {
  const { isConfigured } = getSupabaseConfig();
  return NextResponse.json({
    status: "ok",
    service: "applyflow",
    supabaseConfigured: isConfigured,
    adminConfigured: isSupabaseAdminConfigured(),
    timestamp: new Date().toISOString(),
  });
}
