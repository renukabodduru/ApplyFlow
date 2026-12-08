import { NextResponse } from "next/server";
import { computeAnalytics } from "@/lib/analytics/compute";
import { serverError } from "@/lib/api/helpers";
import { requireApiAuth } from "@/lib/supabase/server";

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const [appsResult, eventsResult] = await Promise.all([
    supabase
      .from("applications")
      .select("id, status, platform, applied_date, created_at")
      .eq("user_id", user.id),
    supabase
      .from("application_events")
      .select("application_id, to_status")
      .eq("user_id", user.id)
      .eq("event_type", "status_changed"),
  ]);

  if (appsResult.error) return serverError(appsResult.error.message);
  if (eventsResult.error) return serverError(eventsResult.error.message);

  const summary = computeAnalytics(
    appsResult.data ?? [],
    eventsResult.data ?? []
  );

  return NextResponse.json(summary);
}
