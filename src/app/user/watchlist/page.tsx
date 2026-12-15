"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Search, X } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useUserWatchlist } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { WatchlistCard } from "@/components/dashboards/bid-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "upcoming", label: "Upcoming" },
  { key: "ended", label: "Ended" },
] as const;

export default function WatchlistPage() {
  const actor = useCurrentActor();
  const userId = actor.kind === "bidder" ? actor.id : undefined;
  const list = useUserWatchlist(userId);
  const auctions = useAppStore((s) => s.auctions);
  const [tab, setTab] = React.useState<(typeof TABS)[number]["key"]>("all");
  const [query, setQuery] = React.useState("");

  const visible = list.filter((a) => (tab === "all" || a.status === tab) && (!query.trim() || a.title.toLowerCase().includes(query.trim().toLowerCase())));
  const counts = {
    all: list.length,
    live: list.filter((a) => a.status === "live").length,
    upcoming: list.filter((a) => a.status === "upcoming").length,
    ended: list.filter((a) => a.status === "ended").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Watchlist"
        title="Lots you are watching"
        description="Saved lots with live countdowns. We will remind you before a watched lot closes."
        actions={<Button asChild variant="outline" size="sm"><Link href="/auctions?status=live"><Heart /> Discover more lots</Link></Button>}
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter watchlist">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                tab === t.key ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200",
              )}
            >
              {t.label} <span className={cn("tnum ml-1 text-[11px]", tab === t.key ? "text-gold-300" : "text-ink-400")}>{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search saved lots…" className="pl-9" aria-label="Search watchlist" />
          {query && (
            <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Heart />}
          title={list.length === 0 ? "Your watchlist is empty" : "No lots match this view"}
          description={list.length === 0 ? "Tap the heart on any lot to save it here — we'll track the countdown for you." : "Try another tab or clear your search."}
          action={<Button asChild size="sm"><Link href={tab === "upcoming" ? "/auctions?status=upcoming" : "/auctions"}>{tab === "upcoming" ? "Browse upcoming lots" : "Browse all auctions"}</Link></Button>}
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((a) => <WatchlistCard key={a.id} auction={auctions.find((x) => x.id === a.id) ?? a} />)}
          </div>
          <p className="text-center text-[12px] text-ink-400">{list.length} saved lot{list.length === 1 ? "" : "s"} · Watchlist is stored in your browser for this demo.</p>
        </>
      )}
    </div>
  );
}
