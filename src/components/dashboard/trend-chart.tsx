"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TrendPoint {
  date: string;
  label: string;
  count: number;
}

export function DashboardTrendChart({ data }: { data: TrendPoint[] }) {
  const hasAnyActivity = data.some((d) => d.count > 0);

  if (!hasAnyActivity) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-stone-200 bg-[#FAF9F7] px-4 text-center">
        <p className="text-sm font-medium text-zinc-700">
          No application activity in the last 14 days
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Your daily submission trend will appear here as you log applications.
        </p>
      </div>
    );
  }

  return (
    <div
      className="h-56 w-full"
      role="img"
      aria-label="Daily application trend chart over the last 14 days"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
        >
          <defs>
            <linearGradient id="applyflowOrange" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F97316" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#E7E5E4"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#71717A" }}
            minTickGap={20}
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
              boxShadow: "0 8px 24px -6px rgba(24,24,27,0.08)",
            }}
            labelStyle={{ fontWeight: 600, color: "#18181B" }}
          />
          <Area
            type="monotone"
            dataKey="count"
            name="Applications"
            stroke="#F97316"
            strokeWidth={2}
            fill="url(#applyflowOrange)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
