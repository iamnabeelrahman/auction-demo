"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, Gavel, MoreHorizontal, Pause, PencilLine, Play, Plus, Search, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel } from "@/components/dashboards/widgets";
import { AuctionFormDialog } from "@/components/forms/auction-form";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/dialog";
import { formatDateTimeShort, formatMoney, cn } from "@/lib/utils";
import type { Auction } from "@/types";

const TABS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "upcoming", label: "Upcoming" },
  { key: "draft", label: "Drafts" },
  { key: "paused", label: "Paused" },
  { key: "ended", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export function AuctionsManager({ sellerId, allowCreate = true }: { sellerId?: string; allowCreate?: boolean }) {
  const actor = useCurrentActor();
  const sid = sellerId ?? (actor.kind === "seller" ? actor.id : undefined);
  const currency = useCurrency();
  const all = useAppStore((s) => s.auctions);
  const setAuctionStatus = useAppStore((s) => s.setAuctionStatus);
  const closeAuction = useAppStore((s) => s.closeAuction);
  const deleteAuction = useAppStore((s) => s.deleteAuction);
  const params = useSearchParams();
  const initial = (params.get("status") as (typeof TABS)[number]["key"]) || "all";

  const [tab, setTab] = React.useState<(typeof TABS)[number]["key"]>(TABS.some((t) => t.key === initial) ? initial : "all");
  const [query, setQuery] = React.useState("");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Auction | null>(null);
  const [closing, setClosing] = React.useState<Auction | null>(null);
  const [deleting, setDeleting] = React.useState<Auction | null>(null);

  const mine = React.useMemo(() => (sid ? all.filter((a) => a.sellerId === sid) : all), [all, sid]);

  const filtered = React.useMemo(() => {
    let list = mine;
    if (tab !== "all") list = list.filter((a) => (tab === "ended" ? a.status === "ended" : tab === "draft" ? a.status === "draft" : a.status === tab));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((a) => `${a.title} ${a.lotRef}`.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [mine, tab, query]);

  const counts = React.useMemo(() => ({
    all: mine.length,
    live: mine.filter((a) => a.status === "live").length,
    upcoming: mine.filter((a) => a.status === "upcoming").length,
    draft: mine.filter((a) => a.status === "draft").length,
    paused: mine.filter((a) => a.status === "paused").length,
    ended: mine.filter((a) => a.status === "ended").length,
    cancelled: mine.filter((a) => a.status === "cancelled").length,
  }), [mine]);

  const totalBids = mine.reduce((s, a) => s + a.bidCount, 0);
  const liveValue = mine.filter((a) => a.status === "live").reduce((s, a) => s + (a.currentBid || a.startingPrice), 0);

  const act = (fn: () => { ok: boolean; message: string }, opts?: { destructive?: boolean }) => {
    const res = fn();
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
    void opts;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={sellerId ? "My auctions" : "Auction management"}
        title={sellerId ? "My auctions" : "All auctions"}
        description={sellerId ? "Create, schedule, pause and review every lot in your catalogue." : "Moderate every lot on the platform — publish, pause, cancel or close auctions."}
        actions={allowCreate ? <Button variant="gold" size="sm" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> {sellerId ? "Create auction" : "Create auction"}</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Live lots" value={String(counts.live)} icon={Play} accent="green" hint={`${formatMoney(liveValue, currency, { compact: true })} in play`} />
        <MetricCard label="Upcoming / scheduled" value={String(counts.upcoming)} icon={Gavel} accent="gold" hint={`${counts.draft} drafts`} />
        <MetricCard label="Completed" value={String(counts.ended)} icon={CheckCircle2} accent="ink" hint={`${mine.filter((a) => a.status === "ended" && a.outcome === "sold").length} sold`} />
        <MetricCard label="Bids received" value={String(totalBids)} icon={Eye} accent="ink" hint="across all your lots" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={cn("rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer", tab === t.key ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200")} aria-pressed={tab === t.key}>
              {t.label} <span className={cn("tnum ml-0.5 text-[11px]", tab === t.key ? "text-gold-300" : "text-ink-400")}>{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or lot ref…" className="pl-9" aria-label="Search auctions" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Gavel />}
              title={tab === "all" ? "No auctions yet" : `No ${tab} auctions`}
              description="Create a new auction to see it listed here."
              action={allowCreate ? <Button size="sm" variant="gold" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Create auction</Button> : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                  <th className="px-5 py-3">Lot</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Current / start</th>
                  <th className="px-3 py-3 text-right">Bids</th>
                  <th className="px-3 py-3">Schedule</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                    <td className="px-5 py-3">
                      <Link href={`/auction/${a.id}`} className="flex items-center gap-3">
                        <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={a.images[0]} alt="" /></span>
                        <span className="min-w-0">
                          <span className="block max-w-[260px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{a.title}</span>
                          <span className="block text-[11.5px] text-ink-400">Lot {a.lotRef} · {a.auctionType}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={a.status} pulse={a.status === "live"} /></td>
                    <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">
                      {a.status === "ended" && a.outcome === "sold" && a.winningBid ? formatMoney(a.winningBid, currency) : formatMoney(a.currentBid || a.startingPrice, currency)}
                      <span className="block text-[11px] font-normal text-ink-400">{a.status === "live" || a.status === "ended" ? "current" : "starting"}</span>
                    </td>
                    <td className="tnum px-3 py-3 text-right text-ink-700">{a.bidCount}</td>
                    <td className="px-3 py-3 text-[12px] text-ink-600">
                      {a.status === "live" ? <Countdown to={a.endAt} variant="compact" prefix="Closes " /> : a.status === "upcoming" ? <span>Opens {formatDateTimeShort(a.startAt)}</span> : <span>{formatDateTimeShort(a.startAt)} → {formatDateTimeShort(a.endAt)}</span>}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(a.status === "draft" || a.status === "upcoming") && (
                          <Button size="sm" variant="outline" onClick={() => act(() => setAuctionStatus(a.id, "live"))}>
                            <Play className="size-3.5" /> {a.status === "draft" ? "Publish" : "Go live now"}
                          </Button>
                        )}
                        {a.status === "live" && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => setClosing(a)}><Square className="size-3.5" /> Close</Button>
                            <Button size="icon-sm" variant="ghost" onClick={() => act(() => setAuctionStatus(a.id, "paused"))} aria-label="Pause auction"><Pause className="size-4" /></Button>
                          </>
                        )}
                        {a.status === "paused" && (
                          <Button size="sm" variant="outline" onClick={() => act(() => setAuctionStatus(a.id, "live"))}><Play className="size-3.5" /> Resume</Button>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon-sm" variant="ghost" aria-label="More actions"><MoreHorizontal className="size-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem asChild><Link href={`/auction/${a.id}`}><Eye /> View lot page</Link></DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setEditing(a); setFormOpen(true); }}><PencilLine /> Edit details</DropdownMenuItem>
                            {a.status !== "ended" && a.status !== "cancelled" && (
                              <DropdownMenuItem onClick={() => setClosing(a)}><Square /> Close &amp; declare result</DropdownMenuItem>
                            )}
                            {a.status === "upcoming" && (
                              <DropdownMenuItem onClick={() => act(() => setAuctionStatus(a.id, "draft"))}><Pause /> Move back to draft</DropdownMenuItem>
                            )}
                            {a.status !== "cancelled" && a.status !== "ended" && (
                              <DropdownMenuItem onClick={() => act(() => setAuctionStatus(a.id, "cancelled"))}><X /> Cancel auction</DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => setDeleting(a)}><Trash2 /> Delete permanently</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {allowCreate && (
        <AuctionFormDialog
          open={formOpen}
          onOpenChange={(o) => { setFormOpen(o); if (!o) setEditing(null); }}
          auction={editing}
          lockSellerId={sid}
        />
      )}

      <ConfirmDialog
        open={!!closing}
        onOpenChange={(o) => { if (!o) setClosing(null); }}
        title={`Close ${closing?.lotRef} now?`}
        description="Bidding will stop immediately. If the highest bid meets any reserve, the leading bidder wins and the order is created; otherwise the lot is recorded as unsold."
        confirmLabel="Close auction"
        onConfirm={() => {
          if (closing) act(() => closeAuction(closing.id));
          setClosing(null);
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => { if (!o) setDeleting(null); }}
        title={`Delete ${deleting?.lotRef}?`}
        description="This removes the lot and its bidding history from the demo catalogue. This cannot be undone."
        confirmLabel="Delete auction"
        destructive
        onConfirm={() => {
          if (deleting) act(() => deleteAuction(deleting.id));
          setDeleting(null);
        }}
      />
    </div>
  );
}

export default function SellerAuctionsPage() {
  return <React.Suspense fallback={null}><AuctionsManager /></React.Suspense>;
}
