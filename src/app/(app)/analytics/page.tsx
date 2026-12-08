"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Plus, RefreshCw } from "lucide-react";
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
import { STATUS_META } from "@/lib/constants";
import type { AnalyticsSummary } from "@/types/database";

const PLATFORM_COLORS = [
  "#F97316",
  "#38BDF8",
  "#A78BFA",
  "#34D399",
  "#FBBF24",
  "#FB7185",
  "#A8A29E",
];

export default function AnalyticsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await fetch("/api/analytics");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load analytics");
      return json as AnalyticsSummary;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-sm text-rose-700">
          {error instanceof Error ? error.message : "Failed to load analytics"}
        </p>
        <Button variant="secondary" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Job Search Analytics
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Metrics calculated directly from your real application history and stage transitions.
        </p>
      </div>

      {/* Summary Rates */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-zinc-500">Total Applications</p>
          <p className="mt-2 text-3xl font-semibold font-mono text-zinc-900">
            {data.totalApplications}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-zinc-500">
            Interview Conversion Rate
          </p>
          <p className="mt-2 text-3xl font-semibold font-mono text-orange-600">
            {data.interviewConversionRate}%
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Submitted roles reaching Interview or Offer
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-zinc-500">Response Rate</p>
          <p className="mt-2 text-3xl font-semibold font-mono text-sky-700">
            {data.responseRate}%
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Submitted roles moving past Applied
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-zinc-500">Offer Rate</p>
          <p className="mt-2 text-3xl font-semibold font-mono text-emerald-700">
            {data.offerRate}%
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Submitted roles resulting in Offer
          </p>
        </Card>
      </div>

      {data.totalApplications === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data yet"
          description="Log your job applications to unlock pipeline breakdown, conversion rates, and platform performance charts."
          action={
            <Link
              href="/applications?new=1"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-medium text-white hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              Add your first application
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Applications Over Time */}
          <Card>
            <CardHeader>
              <CardTitle>Applications Over Time</CardTitle>
              <CardDescription>Daily applications in the last 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="h-64 w-full"
                role="img"
                aria-label="Applications over the last 30 days area chart"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.overTime}
                    margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="overTimeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F97316" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5E4" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "#71717A" }}
                      minTickGap={24}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "#71717A" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E7E5E4",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Applications"
                      stroke="#F97316"
                      strokeWidth={2}
                      fill="url(#overTimeGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Applications by Status */}
          <Card>
            <CardHeader>
              <CardTitle>Applications by Status</CardTitle>
              <CardDescription>Current pipeline distribution across 8 stages</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="h-64 w-full"
                role="img"
                aria-label="Applications by pipeline status bar chart"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.byStatus}
                    margin={{ top: 10, right: 10, left: -24, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5E4" />
                    <XAxis
                      dataKey="status"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 10, fill: "#52525B" }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "#71717A" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E7E5E4",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" name="Applications" radius={[6, 6, 0, 0]}>
                      {data.byStatus.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_META[entry.status].chartColor}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Distribution by Platform */}
          <Card>
            <CardHeader>
              <CardTitle>Distribution by Platform</CardTitle>
              <CardDescription>Where your applications originate</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="h-64 w-full"
                role="img"
                aria-label="Applications distribution by job platform pie chart"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.byPlatform}
                      dataKey="count"
                      nameKey="platform"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={3}
                    >
                      {data.byPlatform.map((entry, idx) => (
                        <Cell
                          key={entry.platform}
                          fill={PLATFORM_COLORS[idx % PLATFORM_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E7E5E4",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Monthly Job-Search Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Monthly Job-Search Activity</CardTitle>
              <CardDescription>Applications, interviews, and offers (last 6 months)</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="h-64 w-full"
                role="img"
                aria-label="Monthly job search activity bar chart"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.monthlyActivity}
                    margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5E4" />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "#71717A" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "#71717A" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E7E5E4",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar
                      dataKey="applications"
                      name="Applications"
                      fill="#38BDF8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="interviews"
                      name="Interviews"
                      fill="#F97316"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="offers"
                      name="Offers"
                      fill="#34D399"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
