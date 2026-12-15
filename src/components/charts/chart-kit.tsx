"use client";

import * as React from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

export const CHART_COLORS = ["#bd9142", "#172744", "#4a5f7e", "#dcbf7c", "#1e7a4e", "#b3261e", "#6d82a0", "#85592c"];

const AXIS = { stroke: "#d5cdbd", tickLine: false, axisLine: false } as const;

export function ChartTooltip({ active, payload, label, formatter }: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string; dataKey?: string }>;
  label?: string | number;
  formatter?: (v: number | string, name?: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-white px-3 py-2 text-[12px] shadow-md">
      {label !== undefined && <p className="mb-1 font-semibold text-ink-900">{label}</p>}
      <div className="space-y-0.5">
        {payload.map((p, i) => (
          <p key={i} className="flex items-center gap-2 text-ink-600">
            <span className="inline-block size-2 rounded-full" style={{ background: p.color ?? CHART_COLORS[i % CHART_COLORS.length] }} />
            <span>{p.name}:</span>
            <span className="tnum ml-auto font-semibold text-ink-900">{formatter ? formatter(p.value ?? 0, p.name) : p.value}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Revenue / trend area chart
// ---------------------------------------------------------------------------
export interface SeriesPoint { label: string; [key: string]: string | number }

export function AreaTrendChart({ data, series, height = 260, valueFormatter, className }: {
  data: SeriesPoint[];
  series: { key: string; name: string; color?: string }[];
  height?: number;
  valueFormatter?: (v: number) => string;
  className?: string;
}) {
  const fmt = valueFormatter ?? ((v: number) => `₹${(v / 100000).toFixed(0)} L`);
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e9e3d6" vertical={false} />
          <XAxis dataKey="label" {...AXIS} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis {...AXIS} tick={{ fontSize: 11 }} tickFormatter={(v: number) => fmt(v).replace("₹", "")} width={56} />
          <Tooltip content={<ChartTooltip formatter={(v) => fmt(Number(v))} />} cursor={{ stroke: "#bd9142", strokeDasharray: "3 3" }} />
          {series.map((s, i) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth={2.2}
              fill={`url(#grad-${s.key})`}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bar chart
// ---------------------------------------------------------------------------
export function BarsChart({ data, series, height = 240, stacked, xKey = "label", valueFormatter, className, horizontal }: {
  data: SeriesPoint[];
  series: { key: string; name: string; color?: string }[];
  height?: number;
  stacked?: boolean;
  xKey?: string;
  valueFormatter?: (v: number) => string;
  className?: string;
  horizontal?: boolean;
}) {
  const fmt = valueFormatter ?? ((v: number) => String(v));
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, bottom: 0, left: horizontal ? 8 : -8 }} barCategoryGap={horizontal ? "28%" : "34%"}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e9e3d6" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" {...AXIS} tick={{ fontSize: 11 }} tickFormatter={(v: number) => fmt(v)} />
              <YAxis type="category" dataKey={xKey} {...AXIS} width={120} tick={{ fontSize: 11 }} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} {...AXIS} tick={{ fontSize: 11 }} />
              <YAxis {...AXIS} tick={{ fontSize: 11 }} tickFormatter={(v: number) => fmt(v)} width={52} />
            </>
          )}
          <Tooltip content={<ChartTooltip formatter={(v) => fmt(Number(v))} />} cursor={{ fill: "rgba(189,145,66,0.08)" }} />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} stackId={stacked ? "a" : undefined} fill={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} radius={stacked ? [0, 0, 0, 0] : [4, 4, 0, 0]} maxBarSize={horizontal ? 22 : 38} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Line chart (multi-series)
// ---------------------------------------------------------------------------
export function LinesChart({ data, series, height = 240, valueFormatter, className }: {
  data: SeriesPoint[];
  series: { key: string; name: string; color?: string }[];
  height?: number;
  valueFormatter?: (v: number) => string;
  className?: string;
}) {
  const fmt = valueFormatter ?? ((v: number) => String(v));
  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e9e3d6" vertical={false} />
          <XAxis dataKey="label" {...AXIS} tick={{ fontSize: 11 }} />
          <YAxis {...AXIS} tick={{ fontSize: 11 }} tickFormatter={(v: number) => fmt(v)} width={52} />
          <Tooltip content={<ChartTooltip formatter={(v) => fmt(Number(v))} />} cursor={{ stroke: "#bd9142", strokeDasharray: "3 3" }} />
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2.2} dot={{ r: 2.5, fill: "#fff", strokeWidth: 2 }} activeDot={{ r: 4 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Donut chart
// ---------------------------------------------------------------------------
export function DonutChart({ data, height = 230, centerLabel, centerValue, valueFormatter, className }: {
  data: { name: string; value: number; color?: string }[];
  height?: number;
  centerLabel?: string;
  centerValue?: string;
  valueFormatter?: (v: number) => string;
  className?: string;
}) {
  const fmt = valueFormatter ?? ((v: number) => String(v));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className={cn("relative w-full", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="88%" paddingAngle={2} stroke="#fff" strokeWidth={2}>
            {data.map((d, i) => (
              <Cell key={d.name} fill={d.color ?? CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip formatter={(v) => fmt(Number(v))} />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => {
              const item = data.find((d) => d.name === value);
              return <span className="text-[12px] text-ink-600">{value} · {total > 0 && item ? Math.round((item.value / total) * 100) : 0}%</span>;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      {(centerValue || centerLabel) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-10">
          {centerValue && <span className="tnum font-display text-2xl font-semibold text-ink-900">{centerValue}</span>}
          {centerLabel && <span className="mt-0.5 text-[11px] uppercase tracking-wider text-ink-400">{centerLabel}</span>}
        </div>
      )}
    </div>
  );
}
