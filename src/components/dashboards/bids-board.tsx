"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Gavel, Search, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useBidderSummary, useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { BidRow, BidsTableHead, WonCard } from "@/components/dashboards/bid-row";
import { downloadCsv, MetricCard } from "@/components/dashboards/widgets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMoney } from "@/lib/utils";

export type BidsVariant = "all" | "active" | "lost" | "won";

const META: Record<BidsVariant, { eyebrow: string; title: string; description: string }> = {
  all: { eyebrow: "My bids", title: "All bids placed", description: "Every lot you have bid on, with your latest bid and the current standing." },
  active: { eyebrow: "Live", title: "Active bids", description: "Lots still open where you are leading or have been outbid. Respond before the hammer falls." },
  lost: { eyebrow: "Closed", title: "Lost auctions", description: "Lots that closed without you as the winning bidder. Study the results or find similar lots." },
  won: { eyebrow: "Congratulations", title: "Won auctions & checkout", description: "Lots you won. Settle the hammer price plus 12% buyer's premium to arrange delivery." },
};

export function BidderBidsBoard({ variant }: { variant: BidsVariant }) {
  const actor = useCurrentActor();
  const userId = actor.kind === "bidder" ? actor.id : undefined;
  const currency = useCurrency();
  const { rows } = useBidderSummary(userId);
  const orders = useAppStore((s) => s.orders);
  const [query, setQuery] = React.useState("");
  const [standing, setStanding] = React.useState<"all" | "leading" | "outbid">("all");
  const [sort, setSort] = React.useState<"recent" | "highest" | "ending">("recent");
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 6;

  const scoped = React.useMemo(() => {
    if (variant === "active") return rows.filter((r) => r.status === "leading" || r.status === "outbid");
    if (variant === "won") return rows.filter((r) => r.status === "won");
    if (variant === "lost") return rows.filter((r) => r.status === "lost");
    return rows;
  }, [rows, variant]);

  const filtered = React.useMemo(() => {
    let list = scoped;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((r) => `${r.auction.title} ${r.auction.lotRef}`.toLowerCase().includes(q));
    }
    if (variant === "active" && standing !== "all") list = list.filter((r) => r.status === standing);
    const sorted = [...list];
    if (sort === "recent") sorted.sort((a, b) => +new Date(b.myBids[0].placedAt) - +new Date(a.myBids[0].placedAt));
    if (sort === "highest") sorted.sort((a, b) => b.myHighest - a.myHighest);
    if (sort === "ending") sorted.sort((a, b) => +new Date(a.auction.endAt) - +new Date(b.auction.endAt));
    return sorted;
  }, [scoped, query, standing, sort, variant]);

  React.useEffect(() => { setPage(1); }, [query, standing, sort, variant]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalValue = scoped.reduce((s, r) => s + r.myHighest, 0);
  const leading = scoped.filter((r) => r.status === "leading").length;
  const outbid = scoped.filter((r) => r.status === "outbid").length;
  const wonRows = rows.filter((r) => r.status === "won");

  const exportCsv = () => {
    downloadCsv(
      `darbar-${variant}-bids.csv`,
      [
        ["Auction", "Lot Ref", "Status", "My latest bid (INR)", "Current highest (INR)", "Bids placed", "Ends"],
        ...filtered.map((r) => [r.auction.title, r.auction.lotRef, r.status, r.myHighest, r.auction.currentBid || r.auction.startingPrice, r.myBids.length, r.auction.endAt]),
      ],
    );
    toast.success("CSV exported", { description: `${filtered.length} rows saved to your downloads.` });
  };

  const meta = META[variant];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={meta.eyebrow}
        title={meta.title}
        description={meta.description}
        actions={
          <>
            {variant === "lost" && <Button asChild variant="outline" size="sm"><Link href="/auctions?status=live"><Gavel /> Find similar live lots</Link></Button>}
            <Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>
          </>
        }
      />

      {/* Summary strip */}
      {variant === "active" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Lots in play" value={String(scoped.length)} icon={Gavel} accent="ink" hint="live auctions you've bid on" />
          <MetricCard label="Currently leading" value={String(leading)} icon={Gavel} accent="green" hint="highest bidder" />
          <MetricCard label="Outbid — action needed" value={String(outbid)} icon={Gavel} accent={outbid > 0 ? "red" : "green"} hint={outbid > 0 ? "place a higher bid" : "all clear"} />
        </div>
      )}
      {variant === "won" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Auctions won" value={String(wonRows.length)} icon={Gavel} accent="gold" hint="lifetime" />
          <MetricCard label="Value of wins" value={formatMoney(wonRows.reduce((s, r) => s + (r.auction.winningBid ?? r.myHighest), 0), currency, { compact: true })} icon={Gavel} accent="ink" hint="hammer prices" />
          <MetricCard label="Awaiting payment" value={String(orders.filter((o) => o.status === "pending_payment").length)} icon={Gavel} accent={orders.some((o) => o.status === "pending_payment") ? "red" : "green"} hint="orders to settle" />
        </div>
      )}
      {variant === "all" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Lots bid on" value={String(rows.length)} icon={Gavel} accent="gold" hint="all time" />
          <MetricCard label="Total bid value" value={formatMoney(rows.reduce((s, r) => s + r.myBids.reduce((x, b) => x + b.amount, 0), 0), currency, { compact: true })} icon={Gavel} accent="ink" hint="sum of every bid" />
          <MetricCard label="Lots won" value={String(wonRows.length)} icon={Gavel} accent="green" hint="hammer in your favour" />
        </div>
      )}
      {variant === "lost" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <MetricCard label="Lots lost" value={String(scoped.length)} icon={Gavel} accent="ink" hint="closed without a win" />
          <MetricCard label="Highest bid placed" value={formatMoney(scoped.reduce((m, r) => Math.max(m, r.myHighest), 0), currency, { compact: true })} icon={Gavel} accent="gold" hint="across lost lots" />
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title or lot reference…" className="pl-9" aria-label="Search bids" />
          {query && (
            <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search">
              <X className="size-4" />
            </button>
          )}
        </div>
        {variant === "active" && (
          <Select value={standing} onValueChange={(v) => setStanding(v as typeof standing)}>
            <SelectTrigger className="sm:w-[168px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All standings</SelectItem>
              <SelectItem value="leading">Leading</SelectItem>
              <SelectItem value="outbid">Outbid</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="sm:w-[176px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most recent bid</SelectItem>
            <SelectItem value="highest">Highest bid value</SelectItem>
            <SelectItem value="ending">Ending soonest</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Gavel />}
          title={variant === "won" ? "No auctions won yet" : variant === "lost" ? "No lost auctions" : variant === "active" ? "No active bids" : "No bids placed yet"}
          description={
            variant === "won"
              ? "When you win a lot, it will appear here with checkout and delivery details."
              : variant === "active"
                ? "You have no bids in live auctions right now."
                : variant === "lost"
                  ? "Lots you bid on that closed without a win will be listed here."
                  : "Browse the saleroom and place your first bid — it only takes a moment."
          }
          action={<Button asChild size="sm"><Link href="/auctions?status=live">Browse live auctions</Link></Button>}
        />
      ) : variant === "won" ? (
        <div className="space-y-4">
          {paged.map((r) => {
            const order = orders.find((o) => o.auctionId === r.auction.id && o.buyerId === userId);
            return <WonCard key={r.auction.id} row={r} orderStatus={order?.status} orderId={order?.id} checkoutHref="/user/won" />;
          })}
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full text-sm">
                <BidsTableHead variant={variant} />
                <tbody>
                  {paged.map((r) => <BidRow key={r.auction.id} row={r} variant={variant} />)}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[12.5px] text-ink-500">
              Showing <span className="tnum font-semibold text-ink-800">{(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}</span> of <span className="tnum font-semibold text-ink-800">{filtered.length}</span> lots
              {totalValue > 0 && variant === "active" ? ` · latest bid value ${formatMoney(totalValue, currency, { compact: true })}` : ""}
            </p>
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft className="size-4" /> Prev</Button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className={`tnum size-8 rounded-md text-[12.5px] font-semibold transition-colors cursor-pointer ${n === safePage ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200"}`}
                  aria-current={n === safePage ? "page" : undefined}
                >
                  {n}
                </button>
              ))}
              <Button variant="outline" size="sm" disabled={safePage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))}>Next <ChevronRight className="size-4" /></Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
