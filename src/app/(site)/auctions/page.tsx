"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft, ChevronRight, Eye, Gavel, Heart, LayoutGrid, List, RotateCcw, Search, SlidersHorizontal, X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { formatMoney, cn, formatNumber, formatDateTimeShort } from "@/lib/utils";
import { AuctionCard } from "@/components/marketplace/auction-card";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { EmptyState } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/misc";
import type { Auction } from "@/types";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "ending", label: "Ending soonest" },
  { value: "newest", label: "Newly listed" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "bids", label: "Most bids" },
  { value: "watched", label: "Most watched" },
] as const;

const PRICE_BUCKETS = [
  { id: "under-1l", label: "Under ₹1 L", min: 0, max: 100000 },
  { id: "1l-5l", label: "₹1 L – ₹5 L", min: 100000, max: 500000 },
  { id: "5l-25l", label: "₹5 L – ₹25 L", min: 500000, max: 2500000 },
  { id: "25l-1cr", label: "₹25 L – ₹1 Cr", min: 2500000, max: 10000000 },
  { id: "above-1cr", label: "Above ₹1 Cr", min: 10000000, max: Number.MAX_SAFE_INTEGER },
] as const;

function priceOf(a: Auction) {
  if (a.status === "ended" && a.outcome === "sold" && a.winningBid) return a.winningBid;
  return a.currentBid || a.startingPrice;
}

function AuctionsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const auctions = useAppStore((s) => s.auctions);
  const categories = useAppStore((s) => s.categories);
  const currency = useCurrency();

  const q = params.get("q") ?? "";
  const catSlug = params.get("category") ?? "all";
  const status = params.get("status") ?? "all";
  const sort = params.get("sort") ?? "ending";
  const bucket = params.get("price") ?? "any";
  const minParam = params.get("min") ?? "";
  const maxParam = params.get("max") ?? "";
  const view = params.get("view") === "list" ? "list" : "grid";
  const page = Math.max(1, parseInt(params.get("page") ?? "1", 10) || 1);
  const endingSoon = params.get("soon") === "1";

  const [searchInput, setSearchInput] = React.useState(q);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [minInput, setMinInput] = React.useState(minParam);
  const [maxInput, setMaxInput] = React.useState(maxParam);

  React.useEffect(() => setSearchInput(q), [q]);
  React.useEffect(() => {
    setMinInput(minParam);
    setMaxInput(maxParam);
  }, [minParam, maxParam]);

  const update = React.useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "" || v === "all" || v === "any") next.delete(k);
        else next.set(k, v);
      }
      if (!("page" in patch)) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `/auctions?${qs}` : "/auctions", { scroll: false });
    },
    [params, router],
  );

  const activeCat = categories.find((c) => c.slug === catSlug);
  const hasFilters = Boolean(q || activeCat || status !== "all" || bucket !== "any" || minParam || maxParam || endingSoon);

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    const bucketDef = PRICE_BUCKETS.find((b) => b.id === bucket);
    const min = bucketDef ? bucketDef.min : Number(minParam) || 0;
    const max = bucketDef ? bucketDef.max : Number(maxParam) || Number.MAX_SAFE_INTEGER;
    let list = auctions.filter((a) => a.status !== "draft" && a.status !== "cancelled");

    if (term) {
      list = list.filter((a) => {
        const hay = `${a.title} ${a.subtitle} ${a.description} ${a.lotRef} ${a.tags.join(" ")} ${a.period}`.toLowerCase();
        return term.split(/\s+/).every((w) => hay.includes(w));
      });
    }
    if (activeCat) list = list.filter((a) => a.categoryId === activeCat.id);
    if (status !== "all") list = list.filter((a) => a.status === status);
    if (status !== "ended" && status !== "all") list = list.filter((a) => a.status !== "ended");
    if (bucket !== "any" || minParam || maxParam) {
      list = list.filter((a) => {
        const p = priceOf(a);
        return p >= min && p <= max;
      });
    }
    if (endingSoon) {
      const cutoff = Date.now() + 24 * 3600_000;
      list = list.filter((a) => a.status === "live" && new Date(a.endAt).getTime() <= cutoff);
    }

    const byEnd = (a: Auction, b: Auction) => +new Date(a.endAt) - +new Date(b.endAt);
    switch (sort) {
      case "newest": list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)); break;
      case "price-asc": list.sort((a, b) => priceOf(a) - priceOf(b)); break;
      case "price-desc": list.sort((a, b) => priceOf(b) - priceOf(a)); break;
      case "bids": list.sort((a, b) => b.bidCount - a.bidCount); break;
      case "watched": list.sort((a, b) => b.watchers - a.watchers); break;
      default: list.sort(byEnd);
    }
    return list;
  }, [auctions, q, activeCat, status, bucket, minParam, maxParam, sort, endingSoon]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const counts = React.useMemo(() => {
    const nonDraft = auctions.filter((a) => a.status !== "draft" && a.status !== "cancelled");
    return {
      all: nonDraft.length,
      live: nonDraft.filter((a) => a.status === "live").length,
      upcoming: nonDraft.filter((a) => a.status === "upcoming").length,
      ended: nonDraft.filter((a) => a.status === "ended").length,
    };
  }, [auctions]);

  const clearAll = () => router.replace("/auctions", { scroll: false });

  const applyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const min = minInput.replace(/[^\d]/g, "");
    const max = maxInput.replace(/[^\d]/g, "");
    update({ price: null, min: min || null, max: max || null });
  };

  const StatusPill = ({ value, label, count }: { value: string; label: string; count: number }) => (
    <button
      onClick={() => update({ status: value === "all" ? null : value })}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
        status === value ? "border-ink-900 bg-ink-900 text-paper-50" : "border-border bg-white text-ink-600 hover:border-gold-400 hover:text-ink-900",
      )}
      aria-pressed={status === value}
    >
      {label}
      <span className={cn("tnum rounded-full px-1.5 text-[11px]", status === value ? "bg-white/15 text-paper-100" : "bg-paper-200 text-ink-500")}>{count}</span>
    </button>
  );

  const FilterPanel = (
    <div className="space-y-7">
      <div>
        <p className="label-caps mb-3">Category</p>
        <div className="space-y-1">
          <button
            onClick={() => update({ category: null })}
            className={cn("flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer", !activeCat ? "bg-gold-50 font-semibold text-gold-900" : "text-ink-600 hover:bg-paper-100")}
          >
            All categories <span className="tnum text-[11px] text-ink-400">{counts.all}</span>
          </button>
          {categories.filter((c) => c.status === "active").map((c) => {
            const n = auctions.filter((a) => a.categoryId === c.id && a.status !== "draft" && a.status !== "cancelled").length;
            return (
              <button
                key={c.id}
                onClick={() => update({ category: c.slug })}
                className={cn("flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer", catSlug === c.slug ? "bg-gold-50 font-semibold text-gold-900" : "text-ink-600 hover:bg-paper-100")}
              >
                {c.name} <span className="tnum text-[11px] text-ink-400">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="label-caps mb-3">Price range</p>
        <div className="space-y-1.5">
          {PRICE_BUCKETS.map((b) => (
            <button
              key={b.id}
              onClick={() => update({ price: bucket === b.id ? null : b.id, min: null, max: null })}
              className={cn("flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer", bucket === b.id ? "bg-gold-50 font-semibold text-gold-900" : "text-ink-600 hover:bg-paper-100")}
            >
              {b.label}
              {bucket === b.id && <X className="size-3.5" />}
            </button>
          ))}
        </div>
        <form onSubmit={applyPrice} className="mt-3 flex items-center gap-2">
          <Input value={minInput} onChange={(e) => setMinInput(e.target.value)} inputMode="numeric" placeholder="Min ₹" className="h-8 text-[13px]" aria-label="Minimum price" />
          <span className="text-ink-300">–</span>
          <Input value={maxInput} onChange={(e) => setMaxInput(e.target.value)} inputMode="numeric" placeholder="Max ₹" className="h-8 text-[13px]" aria-label="Maximum price" />
          <Button type="submit" size="sm" variant="outline" className="shrink-0">Go</Button>
        </form>
      </div>

      <div>
        <p className="label-caps mb-3">Quick filters</p>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-700">
          <Checkbox checked={endingSoon} onCheckedChange={(v) => update({ soon: v === true ? "1" : null })} /> Closing within 24 hours
        </label>
      </div>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="w-full justify-start text-ink-500">
          <RotateCcw /> Clear all filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="bg-background">
      {/* Page head */}
      <div className="border-b border-border bg-paper-100/70">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-7 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-[12px] text-ink-400" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-ink-800">Home</Link>
            <span>/</span>
            <span className="text-ink-700">Auctions</span>
            {activeCat && (<><span>/</span><span className="text-ink-700">{activeCat.name}</span></>)}
          </nav>
          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-[32px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[38px]">
                {activeCat ? activeCat.name : q ? `Results for “${q}”` : "The Auction Catalogue"}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
                {activeCat ? activeCat.description : "Every lot is catalogued by a specialist and published with condition, provenance and estimate details."}
              </p>
            </div>
            <form
              className="flex w-full max-w-md items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                update({ q: searchInput.trim() || null });
              }}
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search lots, refs, periods…" className="pl-9" aria-label="Search auctions" />
              </div>
              <Button type="submit">Search</Button>
            </form>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Status pills + mobile filter button */}
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill value="all" label="All lots" count={counts.all} />
          <StatusPill value="live" label="Live" count={counts.live} />
          <StatusPill value="upcoming" label="Upcoming" count={counts.upcoming} />
          <StatusPill value="ended" label="Results" count={counts.ended} />
          <Button variant="outline" size="sm" className="ml-auto lg:hidden" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal /> Filters {hasFilters && <span className="ml-0.5 size-1.5 rounded-full bg-gold-500" />}
          </Button>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[250px_1fr]">
          {/* Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-[128px] rounded-lg border border-border bg-card p-5 shadow-xs">{FilterPanel}</div>
          </aside>

          {/* Results */}
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-ink-500">
                Showing <span className="font-semibold text-ink-900">{filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}</span> of{" "}
                <span className="font-semibold text-ink-900">{formatNumber(filtered.length)}</span> lots
                {endingSoon && <Badge variant="gold" className="ml-2">Closing soon</Badge>}
              </p>
              <div className="flex items-center gap-2">
                <Select value={sort} onValueChange={(v) => update({ sort: v })}>
                  <SelectTrigger size="sm" className="w-[190px]" aria-label="Sort by">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORTS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex rounded-md border border-border bg-white p-0.5">
                  <button
                    onClick={() => update({ view: null })}
                    className={cn("flex size-7 items-center justify-center rounded-sm transition-colors cursor-pointer", view === "grid" ? "bg-ink-900 text-paper-50" : "text-ink-500 hover:text-ink-900")}
                    aria-label="Grid view" aria-pressed={view === "grid"}
                  >
                    <LayoutGrid className="size-4" />
                  </button>
                  <button
                    onClick={() => update({ view: "list" })}
                    className={cn("flex size-7 items-center justify-center rounded-sm transition-colors cursor-pointer", view === "list" ? "bg-ink-900 text-paper-50" : "text-ink-500 hover:text-ink-900")}
                    aria-label="List view" aria-pressed={view === "list"}
                  >
                    <List className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {paged.length === 0 ? (
              <EmptyState
                icon={<Search />}
                title="No lots match these filters"
                description="Try a different keyword, widen the price range, or clear a filter or two."
                action={<Button variant="outline" onClick={clearAll}><RotateCcw /> Clear all filters</Button>}
              />
            ) : view === "grid" ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {paged.map((a, i) => (
                  <AuctionCard key={a.id} auction={a} priority={i < 3} />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {paged.map((a) => (
                  <AuctionListRow key={a.id} auction={a} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="mt-9 flex items-center justify-center gap-1.5" aria-label="Pagination">
                <Button variant="outline" size="icon-sm" disabled={safePage <= 1} onClick={() => update({ page: String(safePage - 1) })} aria-label="Previous page">
                  <ChevronLeft className="size-4" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => update({ page: String(n) })}
                    aria-current={n === safePage ? "page" : undefined}
                    className={cn(
                      "tnum flex size-8 items-center justify-center rounded-md border text-[13px] font-medium transition-colors cursor-pointer",
                      n === safePage ? "border-ink-900 bg-ink-900 text-paper-50" : "border-border bg-white text-ink-600 hover:border-gold-400",
                    )}
                  >
                    {n}
                  </button>
                ))}
                <Button variant="outline" size="icon-sm" disabled={safePage >= totalPages} onClick={() => update({ page: String(safePage + 1) })} aria-label="Next page">
                  <ChevronRight className="size-4" />
                </Button>
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filters drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(88vw,340px)] flex-col bg-paper-50 shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <p className="font-display text-lg font-semibold text-ink-900">Filters</p>
              <button onClick={() => setFiltersOpen(false)} className="rounded-md p-1.5 text-ink-500 hover:bg-paper-200 cursor-pointer" aria-label="Close filters">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto scroll-thin p-5">{FilterPanel}</div>
            <div className="border-t border-border p-4">
              <Button className="w-full" onClick={() => setFiltersOpen(false)}>Show {filtered.length} lots</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// List view row
// ---------------------------------------------------------------------------
function AuctionListRow({ auction: a }: { auction: Auction }) {
  const currency = useCurrency();
  const session = useAppStore((s) => s.session);
  const watchlist = useAppStore((s) => s.watchlist);
  const toggleWatch = useAppStore((s) => s.toggleWatch);
  const cat = useAppStore((s) => s.categories.find((c) => c.id === a.categoryId));
  const watch = session?.kind === "bidder" ? (watchlist[session.id] ?? []).includes(a.id) : false;
  const ending = new Date(a.endAt).getTime() - Date.now() < 3600_000 && a.status === "live";

  return (
    <article className="group grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-3 shadow-xs transition-all hover:border-gold-300 hover:shadow-md sm:grid-cols-[200px_1fr_auto]">
      <Link href={`/auction/${a.id}`} className="relative block h-40 overflow-hidden rounded-md bg-ink-900 sm:h-full sm:min-h-[140px]">
        <SmartImage src={a.images[0]} alt={a.title} imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
        <span className="absolute top-2 left-2"><StatusBadge status={a.status} pulse /></span>
      </Link>

      <div className="flex min-w-0 flex-col justify-center px-1 sm:px-2">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-400">
          <span>Lot {a.lotRef}</span><span>·</span><span>{cat?.name}</span><span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{[a.period, a.dimensions].filter(Boolean).join(" · ")}</span>
        </div>
        <Link href={`/auction/${a.id}`} className="mt-1 font-display text-[18px] font-semibold leading-snug text-ink-900 hover:text-gold-800">
          {a.title}
        </Link>
        <p className="mt-1 line-clamp-1 text-[13px] text-ink-500">{a.subtitle}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-500">
          <span className="inline-flex items-center gap-1"><Gavel className="size-3.5" /> {a.bidCount} bid{a.bidCount === 1 ? "" : "s"}</span>
          <span className="inline-flex items-center gap-1"><Eye className="size-3.5" /> {formatNumber(a.views)} views</span>
          <span className="inline-flex items-center gap-1"><Heart className="size-3.5" /> {a.watchers} watching</span>
          {a.status === "upcoming" && <span>Opens {formatDateTimeShort(a.startAt)}</span>}
        </div>
      </div>

      <div className="flex flex-col justify-center gap-2 border-t border-border/70 pt-3 sm:min-w-[190px] sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            {a.status === "upcoming" ? "Starting price" : a.status === "ended" ? (a.outcome === "sold" ? "Hammer price" : "Highest bid") : "Current bid"}
          </p>
          <p className="tnum text-xl font-bold text-ink-950">{formatMoney(a.status === "upcoming" ? a.startingPrice : a.status === "ended" && a.outcome === "sold" && a.winningBid ? a.winningBid : a.currentBid || a.startingPrice, currency)}</p>
          {a.status === "live" && (
            <p className="mt-0.5 text-[12px] text-ink-500">
              <Countdown to={a.endAt} variant="compact" prefix="Closes in" className={ending ? "!text-[#a3241c]" : ""} />
            </p>
          )}
          {a.status === "upcoming" && (
            <p className="mt-0.5 text-[12px] text-ink-500"><Countdown to={a.startAt} variant="compact" prefix="Opens in" /></p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="flex-1">
            <Link href={`/auction/${a.id}`}>{a.status === "live" ? "Place a bid" : a.status === "ended" ? "View result" : "View lot"}</Link>
          </Button>
          <button
            onClick={() => {
              if (!session || session.kind !== "bidder") { toast.error("Sign in as a bidder to use the watchlist"); return; }
              const res = toggleWatch(a.id);
              if (res.ok) toast.success(res.message);
            }}
            className={cn("flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer", watch ? "border-gold-500 bg-gold-500 text-ink-950" : "border-border text-ink-500 hover:border-gold-400 hover:text-gold-700")}
            aria-label={watch ? "Remove from watchlist" : "Add to watchlist"}
          >
            <Heart className={cn("size-4", watch && "fill-current")} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function AuctionsPage() {
  return (
    <React.Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-16 text-sm text-muted-foreground">Loading catalogue…</div>}>
      <AuctionsInner />
    </React.Suspense>
  );
}
