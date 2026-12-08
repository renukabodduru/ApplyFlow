import {
  APPLICATION_STATUSES,
  type AnalyticsSummary,
  type ApplicationStatus,
} from "@/types/database";

export interface AnalyticsApplicationRow {
  id: string;
  status: ApplicationStatus;
  platform: string;
  applied_date: string | null;
  created_at: string;
}

export interface AnalyticsEventRow {
  application_id: string;
  to_status: string | null;
}

export function computeAnalytics(
  apps: AnalyticsApplicationRow[],
  events: AnalyticsEventRow[],
  now: Date = new Date()
): AnalyticsSummary {
  const totalApplications = apps.length;

  // Applications that were actually submitted (exclude purely "Saved")
  const submittedApps = apps.filter((a) => a.status !== "Saved");
  const submittedIds = new Set(submittedApps.map((a) => a.id));

  const reachedInterviewIds = new Set<string>();
  const reachedResponseIds = new Set<string>();

  for (const app of submittedApps) {
    if (app.status === "Interview" || app.status === "Offer") {
      reachedInterviewIds.add(app.id);
    }
    if (
      app.status === "Under Review" ||
      app.status === "Assessment" ||
      app.status === "Interview" ||
      app.status === "Offer" ||
      app.status === "Rejected"
    ) {
      reachedResponseIds.add(app.id);
    }
  }

  for (const ev of events) {
    if (!submittedIds.has(ev.application_id)) continue;
    if (ev.to_status === "Interview" || ev.to_status === "Offer") {
      reachedInterviewIds.add(ev.application_id);
    }
    if (
      ev.to_status === "Under Review" ||
      ev.to_status === "Assessment" ||
      ev.to_status === "Interview" ||
      ev.to_status === "Offer" ||
      ev.to_status === "Rejected"
    ) {
      reachedResponseIds.add(ev.application_id);
    }
  }

  const denominator = submittedApps.length;
  const offerCount = apps.filter((a) => a.status === "Offer").length;

  const interviewConversionRate =
    denominator > 0
      ? Math.round((reachedInterviewIds.size / denominator) * 1000) / 10
      : 0;
  const offerRate =
    denominator > 0 ? Math.round((offerCount / denominator) * 1000) / 10 : 0;
  const responseRate =
    denominator > 0
      ? Math.round((reachedResponseIds.size / denominator) * 1000) / 10
      : 0;

  // Status counts
  const statusMap = new Map<ApplicationStatus, number>();
  for (const s of APPLICATION_STATUSES) statusMap.set(s, 0);
  for (const app of apps) {
    statusMap.set(app.status, (statusMap.get(app.status) ?? 0) + 1);
  }
  const byStatus = APPLICATION_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status) ?? 0,
  }));

  // Over time: last 30 days
  const overTimeMap = new Map<string, number>();
  const dayKeys: Array<{ date: string; label: string }> = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    dayKeys.push({ date: iso, label });
    overTimeMap.set(iso, 0);
  }
  for (const app of apps) {
    const rawDate = app.applied_date || app.created_at.slice(0, 10);
    if (overTimeMap.has(rawDate)) {
      overTimeMap.set(rawDate, (overTimeMap.get(rawDate) ?? 0) + 1);
    }
  }
  const overTime = dayKeys.map((d) => ({
    date: d.date,
    label: d.label,
    count: overTimeMap.get(d.date) ?? 0,
  }));

  // By platform
  const platformMap = new Map<string, number>();
  for (const app of apps) {
    const p = app.platform?.trim() || "Other";
    platformMap.set(p, (platformMap.get(p) ?? 0) + 1);
  }
  const byPlatform = Array.from(platformMap.entries())
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count);

  // Monthly activity (last 6 months)
  const monthBuckets: Array<{
    key: string;
    month: string;
    applications: number;
    interviews: number;
    offers: number;
  }> = [];
  const monthIndex = new Map<string, number>();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
    });
    monthIndex.set(key, monthBuckets.length);
    monthBuckets.push({
      key,
      month: label,
      applications: 0,
      interviews: 0,
      offers: 0,
    });
  }

  for (const app of apps) {
    const rawDate = app.applied_date || app.created_at.slice(0, 10);
    const monthKey = rawDate.slice(0, 7);
    const idx = monthIndex.get(monthKey);
    if (idx !== undefined) {
      monthBuckets[idx].applications += 1;
      if (reachedInterviewIds.has(app.id)) {
        monthBuckets[idx].interviews += 1;
      }
      if (app.status === "Offer") {
        monthBuckets[idx].offers += 1;
      }
    }
  }

  return {
    totalApplications,
    interviewConversionRate,
    offerRate,
    responseRate,
    byStatus,
    overTime,
    byPlatform,
    monthlyActivity: monthBuckets.map(({ month, applications, interviews, offers }) => ({
      month,
      applications,
      interviews,
      offers,
    })),
  };
}
