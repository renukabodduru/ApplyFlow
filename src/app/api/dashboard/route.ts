import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/supabase/server";
import { IN_PROGRESS_STATUSES } from "@/lib/constants";
import type { ApplicationStatus, DashboardSummary } from "@/types/database";

export async function GET() {
  const { supabase, user, errorResponse } = await requireApiAuth();
  if (errorResponse || !supabase || !user) return errorResponse!;

  const [appsResult, eventsResult, followUpsResult] = await Promise.all([
    supabase
      .from("applications")
      .select("id, status, applied_date, created_at")
      .eq("user_id", user.id),
    supabase
      .from("application_events")
      .select(
        "id, user_id, application_id, event_type, from_status, to_status, summary, created_at, application:applications(id, company, job_title)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("follow_ups")
      .select(
        "id, user_id, application_id, title, due_date, notes, completed, completed_at, created_at, updated_at, application:applications(id, company, job_title, status)"
      )
      .eq("user_id", user.id)
      .eq("completed", false)
      .order("due_date", { ascending: true })
      .limit(8),
  ]);

  if (appsResult.error) {
    return NextResponse.json({ error: appsResult.error.message }, { status: 500 });
  }
  if (eventsResult.error) {
    return NextResponse.json({ error: eventsResult.error.message }, { status: 500 });
  }
  if (followUpsResult.error) {
    return NextResponse.json(
      { error: followUpsResult.error.message },
      { status: 500 }
    );
  }

  const apps = appsResult.data ?? [];
  const total = apps.length;
  const inProgress = apps.filter((a) =>
    IN_PROGRESS_STATUSES.includes(a.status as ApplicationStatus)
  ).length;
  const interviews = apps.filter((a) => a.status === "Interview").length;
  const rejected = apps.filter((a) => a.status === "Rejected").length;
  const offers = apps.filter((a) => a.status === "Offer").length;

  // Build 14-day trend series from real application records
  const dayCounts = new Map<string, number>();
  const today = new Date();
  const days: Array<{ date: string; label: string }> = [];

  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    days.push({ date: iso, label });
    dayCounts.set(iso, 0);
  }

  for (const app of apps) {
    const rawDate = app.applied_date || app.created_at?.slice(0, 10);
    if (rawDate && dayCounts.has(rawDate)) {
      dayCounts.set(rawDate, (dayCounts.get(rawDate) ?? 0) + 1);
    }
  }

  const trends = days.map((d) => ({
    date: d.date,
    label: d.label,
    count: dayCounts.get(d.date) ?? 0,
  }));

  const summary: DashboardSummary = {
    metrics: {
      total,
      inProgress,
      interviews,
      rejected,
      offers,
    },
    recentActivity: (eventsResult.data ?? []).map((row) => ({
      ...row,
      application: Array.isArray(row.application)
        ? row.application[0] ?? null
        : row.application ?? null,
    })),
    upcomingFollowUps: (followUpsResult.data ?? []).map((row) => ({
      ...row,
      application: Array.isArray(row.application)
        ? row.application[0] ?? null
        : row.application ?? null,
    })),
    trends,
  };

  return NextResponse.json(summary);
}
