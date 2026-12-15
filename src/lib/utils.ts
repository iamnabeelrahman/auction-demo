import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CurrencyCode } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ---------------------------------------------------------------------------
// Currency
// ---------------------------------------------------------------------------

export const CURRENCIES: Record<
  CurrencyCode,
  { code: CurrencyCode; symbol: string; rate: number; locale: string; label: string }
> = {
  INR: { code: "INR", symbol: "₹", rate: 1, locale: "en-IN", label: "Indian Rupee" },
  USD: { code: "USD", symbol: "$", rate: 0.012, locale: "en-US", label: "US Dollar" },
  GBP: { code: "GBP", symbol: "£", rate: 0.0094, locale: "en-GB", label: "British Pound" },
  AED: { code: "AED", symbol: "AED ", rate: 0.044, locale: "en-AE", label: "UAE Dirham" },
};

export function formatMoney(amountInr: number, currency: CurrencyCode = "INR", opts?: { compact?: boolean }) {
  const c = CURRENCIES[currency] ?? CURRENCIES.INR;
  const value = amountInr * c.rate;

  if (opts?.compact) {
    if (currency === "INR") {
      const abs = Math.abs(value);
      if (abs >= 1e7) return `${c.symbol}${trim(value / 1e7)} Cr`;
      if (abs >= 1e5) return `${c.symbol}${trim(value / 1e5)} L`;
      if (abs >= 1e3) return `${c.symbol}${trim(value / 1e3)} K`;
    }
    return c.symbol + trim(value);
  }

  const formatted = new Intl.NumberFormat(c.locale, {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Math.round(value));
  return `${c.symbol}${formatted}`;
}

function trim(n: number) {
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat("en-IN").format(n);
}

export function formatCompactNumber(n: number) {
  if (n >= 1e7) return `${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `${trim(n / 1e5)} L`;
  if (n >= 1e3) return `${trim(n / 1e3)}K`;
  return String(n);
}

// ---------------------------------------------------------------------------
// Dates & time
// ---------------------------------------------------------------------------

export const IST = "Asia/Kolkata";

export function formatDate(iso: string | number | Date, opts?: { withTime?: boolean; short?: boolean }) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const date = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: opts?.short ? "short" : "short",
    year: "numeric",
    timeZone: IST,
  }).format(d);
  if (!opts?.withTime) return date;
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: IST,
  }).format(d);
  return `${date}, ${time}`;
}

export function formatDateTimeShort(iso: string | number | Date) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: IST }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: IST }).format(d);
  return `${date}, ${time}`;
}

export function formatTime(iso: string | number | Date) {
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: IST }).format(
    new Date(iso),
  );
}

export function timeAgo(iso: string | number | Date, now: number = Date.now()) {
  const diff = now - new Date(iso).getTime();
  const future = diff < 0;
  const abs = Math.abs(diff);
  const mins = Math.floor(abs / 60000);
  let out: string;
  if (mins < 1) out = "just now";
  else if (mins < 60) out = `${mins}m`;
  else if (mins < 1440) out = `${Math.floor(mins / 60)}h`;
  else if (mins < 43200) out = `${Math.floor(mins / 1440)}d`;
  else out = formatDate(iso);
  if (out === "just now") return out;
  return future ? `in ${out}` : `${out} ago`;
}

export interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  ended: boolean;
}

export function getTimeParts(target: string | number | Date, now: number): TimeParts {
  const totalMs = new Date(target).getTime() - now;
  const ended = totalMs <= 0;
  const abs = Math.max(0, totalMs);
  return {
    days: Math.floor(abs / 86400000),
    hours: Math.floor((abs / 3600000) % 24),
    minutes: Math.floor((abs / 60000) % 60),
    seconds: Math.floor((abs / 1000) % 60),
    totalMs,
    ended,
  };
}

export function formatCountdown(parts: TimeParts): string {
  if (parts.ended) return "Ended";
  if (parts.days > 0) return `${parts.days}d ${parts.hours}h ${parts.minutes}m`;
  if (parts.hours > 0) return `${parts.hours}h ${parts.minutes}m ${parts.seconds}s`;
  return `${parts.minutes}m ${parts.seconds}s`;
}

export function toInputDateTime(iso: string | number | Date) {
  // Produces a value suitable for <input type="datetime-local"> in IST
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

export function fromInputDateTime(value: string) {
  // Interprets the datetime-local value as IST
  return new Date(new Date(`${value}:00+05:30`).getTime()).toISOString();
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

export function pad(n: number, width = 4) {
  return String(n).padStart(width, "0");
}

/** Deterministic PRNG (mulberry32) for repeatable mock data */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pick<T>(arr: T[], rnd: () => number): T {
  return arr[Math.floor(rnd() * arr.length)];
}

export function sample<T>(arr: T[], count: number, rnd: () => number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < count && copy.length) {
    out.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
  }
  return out;
}

export function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export function pluralize(n: number, singular: string, plural?: string) {
  return `${formatNumber(n)} ${n === 1 ? singular : plural ?? `${singular}s`}`;
}

/** Round to a "nice" bid amount */
export function roundBid(amount: number, increment: number) {
  return Math.ceil(amount / increment) * increment;
}
