"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Award,
  BellRing,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/badge";
import { DashboardTrendChart } from "@/components/dashboard/trend-chart";
import {
  cn,
  formatRelativeTime,
  formatShortDate,
  isDateOverdue,
  isDateToday,
} from "@/lib/utils";
import type { DashboardSummary } from "@/types/database";

export default function DashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load dashboard");
      return json as DashboardSummary;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-3">
          <p className="text-sm font-medium text-rose-700">
            {error instanceof Error ? error.message : "Unable to load dashboard"}
          </p>
          <Button variant="secondary" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const statCards = [
    {
      label: "Total Applications",
      value: data.metrics.total,
      icon: Briefcase,
      tint: "bg-stone-100 text-zinc-700 border-stone-200",
    },
    {
      label: "In Progress",
      value: data.metrics.inProgress,
      icon: Clock,
      tint: "bg-sky-50 text-sky-700 border-sky-200/80",
    },
    {
      label: "Interviews",
      value: data.metrics.interviews,
      icon: CalendarClock,
      tint: "bg-orange-50 text-orange-700 border-orange-200",
    },
    {
      label: "Offers Received",
      value: data.metrics.offers,
      icon: Award,
      tint: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    },
    {
      label: "Rejected",
      value: data.metrics.rejected,
      icon: XCircle,
      tint: "bg-rose-50 text-rose-700 border-rose-200/80",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Workspace Overview
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Real-time snapshot of your active job pipeline, follow-ups, and momentum.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/board"
            className="inline-flex h-9.5 items-center rounded-xl border border-stone-200 bg-white px-3.5 text-sm font-medium text-zinc-700 shadow-2xs hover:bg-stone-50 transition-colors"
          >
            Open Kanban
          </Link>
          <Link
            href="/applications?new=1"
            className="inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-orange-500 px-4 text-sm font-medium text-white shadow-xs hover:bg-orange-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Application
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="p-5 transition-all duration-150 hover:border-stone-300"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500">
                  {stat.label}
                </span>
                <span
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-xl border",
                    stat.tint
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight font-mono text-zinc-900">
                {stat.value}
              </p>
            </Card>
          );
        })}
      </div>

      {data.metrics.total === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Start tracking your job search"
          description="Add your first saved or submitted application to populate pipeline trends, follow-up reminders, and conversion analytics."
          action={
            <Link
              href="/applications?new=1"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-medium text-white shadow-xs hover:bg-orange-600 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add your first application
            </Link>
          }
        />
      ) : null}

      {/* Trends + Upcoming Follow-Ups */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Application Trends</CardTitle>
              <CardDescription>
                Daily applications logged over the last 14 days
              </CardDescription>
            </div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              Full analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            <DashboardTrendChart data={data.trends} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-orange-500" />
                Upcoming Follow-Ups
              </CardTitle>
              <CardDescription>Stay ahead of recruiter check-ins</CardDescription>
            </div>
            <Link
              href="/follow-ups"
              className="text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {data.upcomingFollowUps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-200 bg-[#FAF9F7] px-4 py-8 text-center">
                <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" />
                <p className="mt-2 text-sm font-medium text-zinc-700">
                  All caught up
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  No pending follow-ups scheduled.
                </p>
                <Link
                  href="/follow-ups"
                  className="mt-3 inline-flex text-xs font-medium text-orange-600 hover:text-orange-700"
                >
                  Schedule a reminder
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.upcomingFollowUps.map((item) => {
                  const overdue = isDateOverdue(item.due_date, item.completed);
                  const today = isDateToday(item.due_date);
                  return (
                    <Link
                      key={item.id}
                      href={
                        item.application
                          ? `/applications/${item.application.id}`
                          : "/follow-ups"
                      }
                      className={cn(
                        "block rounded-xl border p-3 transition-colors hover:bg-stone-50",
                        overdue
                          ? "border-rose-200 bg-rose-50/40"
                          : today
                          ? "border-orange-200 bg-orange-50/40"
                          : "border-stone-200/80 bg-white"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900">
                            {item.title}
                          </p>
                          {item.application ? (
                            <p className="truncate text-xs text-zinc-500">
                              {item.application.company} •{" "}
                              {item.application.job_title}
                            </p>
                          ) : null}
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-mono font-medium",
                            overdue
                              ? "bg-rose-100 text-rose-800"
                              : today
                              ? "bg-orange-100 text-orange-800"
                              : "bg-stone-100 text-zinc-600"
                          )}
                        >
                          {overdue
                            ? `Overdue (${formatShortDate(item.due_date)})`
                            : today
                            ? "Today"
                            : formatShortDate(item.due_date)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Application Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-orange-500" />
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest status changes, new applications, and follow-up updates
            </CardDescription>
          </div>
          <Link
            href="/applications"
            className="text-xs font-medium text-orange-600 hover:text-orange-700"
          >
            All applications
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentActivity.length === 0 ? (
            <p className="py-6 text-center text-sm text-zinc-500">
              No activity recorded yet. Changes you make to applications will appear here.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {data.recentActivity.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-400" />
                    <div>
                      <p className="text-sm text-zinc-800">{event.summary}</p>
                      {event.application ? (
                        <Link
                          href={`/applications/${event.application.id}`}
                          className="text-xs font-medium text-zinc-500 hover:text-orange-600"
                        >
                          {event.application.company} — {event.application.job_title}
                        </Link>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 pl-5 sm:pl-0">
                    {event.to_status ? (
                      <StatusBadge
                        status={
                          event.to_status as Parameters<
                            typeof StatusBadge
                          >[0]["status"]
                        }
                      />
                    ) : null}
                    <span className="text-xs font-mono text-zinc-400 whitespace-nowrap">
                      {formatRelativeTime(event.created_at)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
