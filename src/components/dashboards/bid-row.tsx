"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Gavel, Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Auction } from "@/types";
import type { BidderAuctionSummary } from "@/hooks/useData";
import { useCurrency } from "@/hooks/useData";
import { formatMoney, cn, formatDateTimeShort } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/useAppStore";

// ---------------------------------------------------------------------------
// Table-based row for "My Bids" / active / lost / won lists
// ---------------------------------------------------------------------------
export function BidRow({ row, variant = "all" }: { row: BidderAuctionSummary; variant?: "all" | "active" | "lost" | "won" }) {
  const currency = useCurrency();
  const a = row.auction;
  return (
    <tr className="border-b border-border/60 last:border-0 hover:bg-paper-50">
      <td className="px-5 py-3">
        <Link href={`/auction/${a.id}`} className="flex items-center gap-3">
          <span className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-md bg-ink-900">
            <SmartImage src={a.images[0]} alt="" />
          </span>
          <span className="min-w-0">
            <span className="block max-w-[300px] truncate text-[13.5px] font-semibold text-ink-900 hover:text-gold-800">{a.title}</span>
            <span className="block text-[11.5px] text-ink-400">Lot {a.lotRef} · {row.myBids.length} bid{row.myBids.length === 1 ? "" : "s"} placed</span>
          </span>
        </Link>
      </td>
      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(row.myHighest, currency)}</td>
      <td className="tnum px-3 py-3 text-right text-ink-700">{formatMoney(a.status === "ended" && a.outcome === "sold" && a.winningBid ? a.winningBid : a.currentBid || a.startingPrice, currency)}</td>
      <td className="px-3 py-3"><StatusBadge status={row.status} /></td>
      <td className="px-5 py-3 text-right">
        {a.status === "live" ? (
          <Countdown to={a.endAt} variant="compact" />
        ) : a.status === "upcoming" ? (
          <span className="text-[12.5px] text-ink-500"><Countdown to={a.startAt} variant="compact" prefix="Opens in" /></span>
        ) : (
          <span className="text-[12.5px] text-ink-400">Closed {formatDateTimeShort(a.endAt)}</span>
        )}
      </td>
      <td className="px-5 py-3 text-right">
        <Button asChild variant="outline" size="sm">
          <Link href={variant === "won" && row.status === "won" ? "/user/won" : `/auction/${a.id}`}>
            {variant === "won" ? "Checkout" : "View"} <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </td>
    </tr>
  );
}

export function BidsTableHead({ variant = "all" }: { variant?: "all" | "active" | "lost" | "won" }) {
  return (
    <thead>
      <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
        <th className="px-5 py-2.5">Auction</th>
        <th className="px-3 py-2.5 text-right">My latest bid</th>
        <th className="px-3 py-2.5 text-right">{variant === "won" ? "Winning bid" : "Current highest"}</th>
        <th className="px-3 py-2.5">Status</th>
        <th className="px-5 py-2.5 text-right">{variant === "won" ? "Closed" : "Time remaining"}</th>
        <th className="px-5 py-2.5 text-right">Action</th>
      </tr>
    </thead>
  );
}

// ---------------------------------------------------------------------------
// Watchlist card with remove
// ---------------------------------------------------------------------------
export function WatchlistCard({ auction }: { auction: Auction }) {
  const currency = useCurrency();
  const toggleWatch = useAppStore((s) => s.toggleWatch);
  const isLive = auction.status === "live";
  const isUpcoming = auction.status === "upcoming";
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-md">
      <Link href={`/auction/${auction.id}`} className="relative block aspect-[4/3] overflow-hidden bg-ink-900">
        <SmartImage src={auction.images[0]} alt={auction.title} imgClassName="transition-transform duration-700 group-hover:scale-[1.05]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/60 via-transparent to-transparent" />
        <span className="absolute top-3 left-3"><StatusBadge status={auction.status} pulse /></span>
        <span className="absolute bottom-3 left-3 font-mono text-[11px] tracking-wider text-paper-100/90">LOT {auction.lotRef}</span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/auction/${auction.id}`} className="line-clamp-2 font-display text-[16px] font-semibold leading-snug text-ink-900 hover:text-gold-800">{auction.title}</Link>
        <div className="mt-3 flex items-end justify-between gap-2 border-t border-border/70 pt-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">{isUpcoming ? "Starting price" : "Current bid"}</p>
            <p className="tnum text-[18px] font-bold text-ink-950">{formatMoney(isUpcoming ? auction.startingPrice : auction.currentBid || auction.startingPrice, currency)}</p>
          </div>
          <div className="text-right text-[12.5px]">
            {isLive && <Countdown to={auction.endAt} variant="compact" prefix="Ends " />}
            {isUpcoming && <Countdown to={auction.startAt} variant="compact" prefix="Opens " />}
            {auction.status === "ended" && <Badge variant={auction.outcome === "sold" ? "gold" : "muted"}>{auction.outcome === "sold" ? "Sold" : "Unsold"}</Badge>}
          </div>
        </div>
        <div className="mt-3.5 flex gap-2">
          <Button asChild size="sm" className="flex-1"><Link href={`/auction/${auction.id}`}>{isLive ? "Place a bid" : "View lot"}</Link></Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Remove from watchlist"
            onClick={() => {
              const res = toggleWatch(auction.id);
              if (res.ok) toast.success(res.message);
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Won auction card with checkout CTA
// ---------------------------------------------------------------------------
export function WonCard({ row, orderStatus, orderId, checkoutHref = "/user/won" }: { row: BidderAuctionSummary; orderStatus?: string; orderId?: string; checkoutHref?: string }) {
  const currency = useCurrency();
  const a = row.auction;
  const paid = orderStatus && orderStatus !== "pending_payment";
  return (
    <article className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
      <div className="grid gap-0 sm:grid-cols-[200px_1fr]">
        <Link href={`/auction/${a.id}`} className="relative block h-44 bg-ink-900 sm:h-full">
          <SmartImage src={a.images[0]} alt={a.title} />
          <span className="absolute top-3 left-3"><Badge className="border-transparent bg-gold-500 text-ink-950">Won</Badge></span>
        </Link>
        <div className="flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">Lot {a.lotRef} · Closed {formatDateTimeShort(a.endAt)}</p>
              <Link href={`/auction/${a.id}`} className="mt-1 block font-display text-[18px] font-semibold leading-snug text-ink-900 hover:text-gold-800">{a.title}</Link>
            </div>
            {orderStatus && <StatusBadge status={orderStatus} className="shrink-0" />}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <p className="label-caps">Winning bid</p>
              <p className="tnum mt-1 font-semibold text-ink-900">{formatMoney(a.winningBid ?? row.myHighest, currency)}</p>
            </div>
            <div>
              <p className="label-caps">Buyer&apos;s premium</p>
              <p className="tnum mt-1 font-semibold text-ink-900">{formatMoney(Math.round((a.winningBid ?? row.myHighest) * 0.12), currency)}</p>
            </div>
            <div>
              <p className="label-caps">Total payable</p>
              <p className="tnum mt-1 font-bold text-ink-950">{formatMoney(Math.round((a.winningBid ?? row.myHighest) * 1.12), currency)}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {!paid ? (
              <Button asChild variant="gold" size="sm"><Link href={checkoutHref}><Gavel /> Complete checkout</Link></Button>
            ) : (
              <Button asChild variant="outline" size="sm"><Link href={checkoutHref || "/user/won"}>View order <ExternalLink className="size-3.5" /></Link></Button>
            )}
            <Button asChild variant="ghost" size="sm"><Link href={`/auction/${a.id}`}>View lot</Link></Button>
            {orderId && <span className="ml-auto font-mono text-[11px] text-ink-400">{orderId.toUpperCase()}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
