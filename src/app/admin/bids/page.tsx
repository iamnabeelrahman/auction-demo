"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Gavel, ListChecks, RotateCcw, Search, TrendingUp, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, relTime, usePaged } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/dialog";
import { formatMoney, formatDateTimeShort } from "@/lib/utils";
import type { Bid } from "@/types";

export default function AdminBidsPage() {
  const actor = useCurrentActor();
  const canManage = hasPermission(actor, "bids.manage");
  const bids = useAppStore((s) => s.bids);
  const auctions = useAppStore((s) => s.auctions);
  const retractBid = useAppStore((s) => s.retractBid);
  const currency = useCurrency();

  const [filter, setFilter] = React.useState<"all" | "leading" | "outbid" | "won" | "lost" | "retracted">("all");
  const [lot, setLot] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const [confirm, setConfirm] = React.useState<Bid | null>(null);

  const auctionById = React.useMemo(() => new Map(auctions.map((a) => [a.id, a])), [auctions]);

  const filtered = React.useMemo(() => {
    return bids
      .filter((b) => {
        if (filter !== "all" && b.status !== filter) return false;
        if (lot !== "all" && b.auctionId !== lot) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const a = auctionById.get(b.auctionId);
          if (!`${b.bidderName} ${b.id} ${a?.title ?? ""} ${a?.lotRef ?? ""}`.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => +new Date(b.placedAt) - +new Date(a.placedAt));
  }, [bids, filter, lot, query, auctionById]);

  const paged = usePaged(filtered, 12);

  const counts = React.useMemo(() => {
    const c: Record<string, number> = { all: bids.length };
    for (const b of bids) c[b.status] = (c[b.status] ?? 0) + 1;
    return c;
  }, [bids]);

  const totalValue = bids.filter((b) => b.status !== "retracted").reduce((s, b) => s + b.amount, 0);
  const uniqueBidders = new Set(bids.map((b) => b.bidderId)).size;

  const exportCsv = () => {
    downloadCsv("darbar-bid-ledger.csv", [
      ["Bid ID", "Lot Ref", "Auction", "Bidder", "Bidder ID", "Amount (INR)", "Status", "Placed at"],
      ...filtered.map((b) => { const a = auctionById.get(b.auctionId); return [b.id, a?.lotRef ?? "", a?.title ?? "", b.bidderName, b.bidderId, b.amount, b.status, b.placedAt]; }),
    ]);
    toast.success("Bid ledger exported", { description: `${filtered.length} bids saved to your downloads.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Saleroom"
        title="Bid management"
        description="Audit the complete bid ledger. Invalid bids can be retracted, which reverses any winning state on the lot."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export ledger</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total bids" value={String(bids.length)} icon={ListChecks} accent="gold" hint="all lots" />
        <MetricCard label="Bid value" value={formatMoney(totalValue, currency, { compact: true })} icon={TrendingUp} accent="green" hint="excl. retracted" />
        <MetricCard label="Unique bidders" value={String(uniqueBidders)} icon={Users} accent="ink" hint="placed at least one bid" />
        <MetricCard label="Retracted" value={String(counts.retracted ?? 0)} icon={RotateCcw} accent={(counts.retracted ?? 0) > 0 ? "red" : "green"} hint="invalidated by admin" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center">
        <FilterChips value={filter} onChange={setFilter} options={[
          { value: "all", label: "All", count: counts.all },
          { value: "leading", label: "Leading", count: counts.leading ?? 0 },
          { value: "outbid", label: "Outbid", count: counts.outbid ?? 0 },
          { value: "won", label: "Won", count: counts.won ?? 0 },
          { value: "lost", label: "Lost", count: counts.lost ?? 0 },
          { value: "retracted", label: "Retracted", count: counts.retracted ?? 0 },
        ]} />
        <div className="relative flex-1 lg:max-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bidder, lot…" className="pl-9" aria-label="Search bids" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={lot} onValueChange={setLot}>
          <SelectTrigger className="lg:w-[220px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All lots</SelectItem>
            {auctions.filter((a) => a.bidCount > 0).sort((a, b) => b.bidCount - a.bidCount).map((a) => <SelectItem key={a.id} value={a.id}>{a.lotRef} · {a.title.slice(0, 28)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Gavel />} title="No bids match" description="Adjust the filters or search query." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[960px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Bid ID</th>
                    <th className="px-3 py-3">Lot</th>
                    <th className="px-3 py-3">Bidder</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Placed</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((b) => {
                    const a = auctionById.get(b.auctionId);
                    return (
                      <tr key={b.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                        <td className="px-5 py-3 font-mono text-[12px] font-semibold text-ink-700">{b.id.toUpperCase()}</td>
                        <td className="px-3 py-3">
                          {a ? (
                            <Link href={`/auction/${a.id}`} className="flex items-center gap-2.5">
                              <span className="relative block h-9 w-11 shrink-0 overflow-hidden rounded bg-ink-900"><SmartImage src={a.images[0]} alt="" /></span>
                              <span className="min-w-0">
                                <span className="block max-w-[200px] truncate text-[12.5px] font-medium text-ink-800 hover:text-gold-800">{a.title}</span>
                                <span className="block text-[11px] text-ink-400">Lot {a.lotRef}</span>
                              </span>
                            </Link>
                          ) : "—"}
                        </td>
                        <td className="px-3 py-3">
                          <p className="text-[13px] font-medium text-ink-900">{b.bidderName}</p>
                          <p className="font-mono text-[11px] text-ink-400">{b.bidderId.toUpperCase()}</p>
                        </td>
                        <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(b.amount, currency)}</td>
                        <td className="px-3 py-3"><StatusBadge status={b.status} /></td>
                        <td className="px-3 py-3 text-[12px] text-ink-500">{relTime(b.placedAt)}<span className="block text-[11px] text-ink-400">{formatDateTimeShort(b.placedAt)}</span></td>
                        <td className="px-5 py-3 text-right">
                          {b.status !== "retracted" ? (
                            <Button size="sm" variant="outline" disabled={!canManage} onClick={() => setConfirm(b)}><RotateCcw className="size-3.5" /> Retract</Button>
                          ) : (
                            <span className="text-[12px] text-ink-400">Invalidated</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="bids" />
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => { if (!o) setConfirm(null); }}
        title="Retract this bid?"
        description={confirm ? `${confirm.bidderName}'s bid of ${formatMoney(confirm.amount, currency)} will be invalidated. If it is the highest bid, the lot's current bid reverts to the previous bid and the bidder is notified.` : ""}
        confirmLabel="Retract bid"
        destructive
        onConfirm={() => { if (confirm) { const r = retractBid(confirm.id); if (r.ok) toast.success(r.message); else toast.error(r.message); setConfirm(null); } }}
      />
    </div>
  );
}
