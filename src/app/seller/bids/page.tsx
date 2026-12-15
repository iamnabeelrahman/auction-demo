"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, Download, Gavel, Search, TrendingUp, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { downloadCsv, MetricCard, Panel, relTime } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { formatMoney, cn } from "@/lib/utils";

export default function SellerBidsPage() {
  const actor = useCurrentActor();
  const sellerId = actor.kind === "seller" ? actor.id : undefined;
  const currency = useCurrency();
  const auctions = useAppStore((s) => s.auctions);
  const bids = useAppStore((s) => s.bids);

  const mine = React.useMemo(() => auctions.filter((a) => a.sellerId === sellerId), [auctions, sellerId]);
  const [lot, setLot] = React.useState<string>("all");
  const [status, setStatus] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");

  const lotIds = React.useMemo(() => new Set(mine.map((a) => a.id)), [mine]);
  const allBids = React.useMemo(
    () => bids.filter((b) => lotIds.has(b.auctionId)).sort((a, b) => +new Date(b.placedAt) - +new Date(a.placedAt)),
    [bids, lotIds],
  );

  const filtered = allBids.filter((b) => {
    if (lot !== "all" && b.auctionId !== lot) return false;
    if (status !== "all" && b.status !== status) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const a = mine.find((x) => x.id === b.auctionId);
      if (!`${b.bidderName} ${a?.title ?? ""} ${a?.lotRef ?? ""}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const uniqueBidders = new Set(allBids.map((b) => b.bidderId)).size;
  const avgBid = allBids.length ? Math.round(allBids.reduce((s, b) => s + b.amount, 0) / allBids.length) : 0;
  const topLot = [...mine].sort((a, b) => b.bidCount - a.bidCount)[0];

  const exportCsv = () => {
    downloadCsv("darbar-seller-bid-activity.csv", [
      ["Lot Ref", "Auction", "Bidder", "Amount (INR)", "Status", "Placed at"],
      ...filtered.map((b) => {
        const a = mine.find((x) => x.id === b.auctionId);
        return [a?.lotRef ?? "", a?.title ?? "", b.bidderName, b.amount, b.status, b.placedAt];
      }),
    ]);
    toast.success("CSV exported", { description: `${filtered.length} bids saved to your downloads.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Bids & activity"
        title="Bidding on your lots"
        description="Every bid received across your catalogue, with bidder activity and leading status."
        actions={<Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total bids" value={String(allBids.length)} icon={Gavel} accent="gold" hint={`${mine.length} lots`} />
        <MetricCard label="Unique bidders" value={String(uniqueBidders)} icon={Users} accent="ink" hint="across your lots" />
        <MetricCard label="Average bid" value={formatMoney(avgBid, currency, { compact: true })} icon={TrendingUp} accent="green" hint="per bid placed" />
        <MetricCard label="Most contested lot" value={topLot ? `${topLot.bidCount} bids` : "—"} icon={Activity} accent="ink" hint={topLot?.lotRef} />
      </div>

      <Tabs defaultValue="bids">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="bids">Bid history</TabsTrigger>
            <TabsTrigger value="lots">By lot</TabsTrigger>
          </TabsList>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <div className="relative sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bidder or lot…" className="pl-9" aria-label="Search bids" />
              {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
            </div>
            <Select value={lot} onValueChange={setLot}>
              <SelectTrigger className="sm:w-[210px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All lots</SelectItem>
                {mine.map((a) => <SelectItem key={a.id} value={a.id}>{a.lotRef} · {a.title.slice(0, 28)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="sm:w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="leading">Leading</SelectItem>
                <SelectItem value="outbid">Outbid</SelectItem>
                <SelectItem value="won">Won</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="retracted">Retracted</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value="bids" className="mt-4">
          <Panel padded={false}>
            {filtered.length === 0 ? (
              <div className="p-5"><EmptyState compact icon={<Gavel />} title="No bids match these filters" description="Try clearing the lot or status filter." /></div>
            ) : (
              <div className="max-h-[560px] overflow-auto scroll-thin">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="sticky top-0 z-10 bg-card">
                    <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                      <th className="px-5 py-3">Bidder</th>
                      <th className="px-3 py-3">Lot</th>
                      <th className="px-3 py-3 text-right">Amount</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Placed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 80).map((b) => {
                      const a = mine.find((x) => x.id === b.auctionId);
                      return (
                        <tr key={b.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                          <td className="px-5 py-3">
                            <p className="text-[13px] font-semibold text-ink-900">{b.bidderName}</p>
                            <p className="font-mono text-[11px] text-ink-400">{b.bidderId.toUpperCase()}</p>
                          </td>
                          <td className="px-3 py-3">
                            {a && (
                              <Link href={`/auction/${a.id}`} className="flex items-center gap-2.5">
                                <span className="relative block h-9 w-11 shrink-0 overflow-hidden rounded bg-ink-900"><SmartImage src={a.images[0]} alt="" /></span>
                                <span className="min-w-0">
                                  <span className="block max-w-[230px] truncate text-[12.5px] font-medium text-ink-800 hover:text-gold-800">{a.title}</span>
                                  <span className="block text-[11px] text-ink-400">Lot {a.lotRef}</span>
                                </span>
                              </Link>
                            )}
                          </td>
                          <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(b.amount, currency)}</td>
                          <td className="px-3 py-3"><StatusBadge status={b.status} /></td>
                          <td className="px-5 py-3 text-right text-[12px] text-ink-500">{relTime(b.placedAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="lots" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {mine.filter((a) => a.bidCount > 0).sort((a, b) => b.bidCount - a.bidCount).map((a) => {
              const lotBids = allBids.filter((b) => b.auctionId === a.id);
              const bidders = new Map<string, number>();
              for (const b of lotBids) bidders.set(b.bidderName, Math.max(bidders.get(b.bidderName) ?? 0, b.amount));
              const top = [...bidders.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3);
              const max = Math.max(...lotBids.map((b) => b.amount), 1);
              return (
                <article key={a.id} className="rounded-lg border border-border bg-card p-4 shadow-xs">
                  <div className="flex items-center gap-3">
                    <Link href={`/auction/${a.id}`} className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={a.images[0]} alt="" /></Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/auction/${a.id}`} className="block truncate text-[13.5px] font-semibold text-ink-900 hover:text-gold-800">{a.title}</Link>
                      <p className="text-[11.5px] text-ink-400">{a.lotRef} · <StatusBadge status={a.status} /></p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-md bg-paper-50 py-2"><p className="tnum text-[15px] font-bold text-ink-900">{a.bidCount}</p><p className="text-[10.5px] text-ink-400">bids</p></div>
                    <div className="rounded-md bg-paper-50 py-2"><p className="tnum text-[15px] font-bold text-ink-900">{bidders.size}</p><p className="text-[10.5px] text-ink-400">bidders</p></div>
                    <div className="rounded-md bg-gold-50 py-2"><p className="tnum text-[15px] font-bold text-ink-950">{formatMoney(a.currentBid || a.startingPrice, currency, { compact: true })}</p><p className="text-[10.5px] text-ink-400">top bid</p></div>
                  </div>
                  <div className="mt-4 space-y-2">
                    {top.map(([name, amount]) => (
                      <div key={name} className="flex items-center gap-2 text-[12px]">
                        <span className="w-28 truncate text-ink-600">{name}</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-200"><div className="h-full rounded-full bg-gold-500" style={{ width: `${(amount / max) * 100}%` }} /></div>
                        <span className="tnum w-20 text-right font-semibold text-ink-900">{formatMoney(amount, currency, { compact: true })}</span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
          {mine.filter((a) => a.bidCount > 0).length === 0 && <EmptyState icon={<Gavel />} title="No bids received yet" description="Once a lot is live, every bid will be broken down here." />}
        </TabsContent>
      </Tabs>
    </div>
  );
}
