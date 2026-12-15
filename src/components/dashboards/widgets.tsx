"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn, formatMoney } from "@/lib/utils";
import type { CurrencyCode } from "@/types";

// ---------------------------------------------------------------------------
// Metric card
// ---------------------------------------------------------------------------
export function MetricCard({
  label, value, icon: Icon, delta, hint, accent, className, href,
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
  delta?: number;
  hint?: string;
  accent?: "gold" | "green" | "red" | "ink";
  className?: string;
  href?: string;
}) {
  const accentBg: Record<string, string> = {
    gold: "border-gold-200 bg-gold-50 text-gold-700",
    green: "border-[#bfdfca] bg-[#eef8f1] text-[#17603c]",
    red: "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]",
    ink: "border-ink-200 bg-ink-50 text-ink-700",
  };
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="label-caps">{label}</p>
        {Icon && (
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md border", accentBg[accent ?? "ink"])}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className="tnum mt-2 font-display text-[28px] font-semibold leading-none tracking-tight text-ink-950">{value}</p>
      <div className="mt-2 flex items-center gap-2 text-[12px]">
        {delta !== undefined && (
          <span className={cn("inline-flex items-center gap-0.5 font-semibold", delta >= 0 ? "text-[#17603c]" : "text-[#a3241c]")}>
            {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        )}
        {hint && <span className="text-ink-400">{hint}</span>}
      </div>
    </>
  );
  const cls = cn("block rounded-lg border border-border bg-card p-5 shadow-xs transition-shadow", href && "hover:border-gold-300 hover:shadow-md", className);
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

// ---------------------------------------------------------------------------
// CSV export helper
// ---------------------------------------------------------------------------
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const escape = (cell: string | number | null | undefined) => {
    const s = cell === null || cell === undefined ? "" : String(cell);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(escape).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function moneyCsv(amountInr: number, currency: CurrencyCode) {
  const value = Math.round(amountInr);
  void currency;
  return value;
}

// ---------------------------------------------------------------------------
// Simple section card with optional header action
// ---------------------------------------------------------------------------
export function Panel({ title, description, action, children, className, padded = true }: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={cn("rounded-lg border border-border bg-card shadow-xs", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[18px] font-semibold leading-tight text-ink-900">{title}</h2>}
            {description && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={cn(padded && "p-5")}>{children}</div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Activity list
// ---------------------------------------------------------------------------
export function ActivityList({ items, className }: { items: { id: string; kind: string; message: string; at: string; href?: string }[]; className?: string }) {
  const dot: Record<string, string> = {
    bid: "bg-gold-500", user: "bg-[#4a5f7e]", auction: "bg-[#1f5f99]", payment: "bg-[#1e7a4e]",
    seller: "bg-[#85592c]", system: "bg-ink-400",
  };
  return (
    <ul className={cn("relative space-y-0", className)}>
      {items.map((it, i) => {
        const content = (
          <>
            <span className="relative mt-1.5 flex size-2.5 shrink-0 items-center justify-center">
              <span className={cn("size-2 rounded-full", dot[it.kind] ?? "bg-ink-300")} />
              {i < items.length - 1 && <span className="absolute top-3.5 left-1/2 h-[calc(100%+10px)] w-px -translate-x-1/2 bg-border" aria-hidden />}
            </span>
            <span className="min-w-0 flex-1 pb-4">
              <span className="block text-[13px] leading-snug text-ink-800">{it.message}</span>
              <span className="mt-0.5 block text-[11.5px] text-ink-400">{relTime(it.at)}</span>
            </span>
          </>
        );
        return (
          <li key={it.id} className="flex gap-3">
            {it.href ? <Link href={it.href} className="flex w-full gap-3 rounded-md transition-colors hover:bg-paper-50">{content}</Link> : <div className="flex w-full gap-3">{content}</div>}
          </li>
        );
      })}
    </ul>
  );
}

export function relTime(iso: string) {
  const now = Date.now();
  const diff = now - new Date(iso).getTime();
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function Money({ amount, currency }: { amount: number; currency: CurrencyCode }) {
  return <span className="tnum">{formatMoney(amount, currency)}</span>;
}

// ---------------------------------------------------------------------------
// Pagination helper (client-side)
// ---------------------------------------------------------------------------
export function usePaged<T>(items: T[], pageSize = 10) {
  const [page, setPage] = React.useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const slice = items.slice((safePage - 1) * pageSize, safePage * pageSize);
  return { page: safePage, setPage, pageCount, slice, total: items.length, pageSize };
}

export function Pager({ page, pageCount, total, pageSize, onPage, unit = "rows" }: {
  page: number; pageCount: number; total: number; pageSize: number; onPage: (p: number) => void; unit?: string;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 px-5 py-3 sm:flex-row">
      <p className="text-[12.5px] text-ink-500">
        Showing <span className="tnum font-semibold text-ink-800">{from}–{to}</span> of <span className="tnum font-semibold text-ink-800">{total}</span> {unit}
      </p>
      <div className="flex items-center gap-1.5">
        <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} className="rounded-md border border-border px-2.5 py-1 text-[12.5px] font-medium text-ink-600 transition-colors hover:border-gold-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">Prev</button>
        {Array.from({ length: pageCount }, (_, i) => i + 1).filter((n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1).map((n, idx, arr) => (
          <React.Fragment key={n}>
            {idx > 0 && n - arr[idx - 1] > 1 && <span className="px-1 text-ink-300">…</span>}
            <button onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined} className={cn("tnum size-7 rounded-md text-[12px] font-semibold transition-colors cursor-pointer", n === page ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200")}>{n}</button>
          </React.Fragment>
        ))}
        <button onClick={() => onPage(Math.min(pageCount, page + 1))} disabled={page >= pageCount} className="rounded-md border border-border px-2.5 py-1 text-[12.5px] font-medium text-ink-600 transition-colors hover:border-gold-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">Next</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small filter chips used in admin toolbars
// ---------------------------------------------------------------------------
export function FilterChips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={cn(
            "rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer",
            value === o.value ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cn("tnum ml-1 text-[11px]", value === o.value ? "text-gold-300" : "text-ink-400")}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
