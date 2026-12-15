"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Eye, Heart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { formatMoney, cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Auction } from "@/types";

// ---------------------------------------------------------------------------
// Auction card (shared by homepage & listings)
// ---------------------------------------------------------------------------
export function AuctionCard({ auction, priority, className }: { auction: Auction; priority?: boolean; className?: string }) {
  const currency = useCurrency();
  const session = useAppStore((s) => s.session);
  const watchlist = useAppStore((s) => s.watchlist);
  const toggleWatch = useAppStore((s) => s.toggleWatch);
  const watch = session?.kind === "bidder" ? (watchlist[session.id] ?? []).includes(auction.id) : false;

  const isLive = auction.status === "live";
  const isUpcoming = auction.status === "upcoming";
  const isEnded = auction.status === "ended";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-md",
        className,
      )}
    >
      <Link href={`/auction/${auction.id}`} className="relative block aspect-[4/3] overflow-hidden bg-ink-900">
        <SmartImage
          src={auction.images[0]}
          alt={auction.title}
          priority={priority}
          imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.045]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/65 via-ink-950/0 to-ink-950/25" />

        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
          {isLive && (
            <Badge variant="live" className="border-transparent bg-[#b3261e] text-white shadow-sm">
              <span className="size-1.5 animate-[pulse-dot_1.8s_ease-in-out_infinite] rounded-full bg-white" /> Live
            </Badge>
          )}
          {isUpcoming && <Badge variant="info" className="border-transparent bg-ink-950/70 text-[#cfe3f6] shadow-sm">Upcoming</Badge>}
          {isEnded && auction.outcome === "sold" && <Badge variant="gold" className="border-transparent bg-gold-500 text-ink-950 shadow-sm">Sold</Badge>}
          {isEnded && auction.outcome === "unsold" && <Badge variant="muted" className="border-transparent bg-ink-950/70 text-ink-100 shadow-sm">Unsold</Badge>}
          {isLive && auction.bidCount > 0 && auction.currentBid >= auction.startingPrice * 1.5 && (
            <Badge variant="dark" className="border-transparent bg-ink-950/60 shadow-sm"><Sparkles className="size-3 text-gold-300" /> Hot</Badge>
          )}
        </div>

        <span className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] font-medium tracking-wider text-paper-100/90">
          LOT {auction.lotRef}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!session) {
              toast.error("Sign in as a bidder to save lots to your watchlist");
              return;
            }
            const res = toggleWatch(auction.id);
            if (session.kind !== "bidder") {
              toast.error("Only bidder accounts have a watchlist");
              return;
            }
            if (res.ok) toast.success(res.message);
          }}
          className={cn(
            "absolute top-2.5 right-2.5 flex size-9 items-center justify-center rounded-full border backdrop-blur-md transition-all cursor-pointer",
            watch
              ? "border-gold-400 bg-gold-500 text-ink-950"
              : "border-white/25 bg-ink-950/45 text-paper-50 hover:border-gold-400 hover:text-gold-300",
          )}
          aria-label={watch ? "Remove from watchlist" : "Add to watchlist"}
          aria-pressed={watch}
        >
          <Heart className={cn("size-[17px]", watch && "fill-current")} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col px-4 pt-3.5 pb-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-400">
          <span className="truncate">{useCategoryLabel(auction.categoryId)}</span>
          <span className="flex shrink-0 items-center gap-1"><Eye className="size-3.5" /> {auction.views > 999 ? `${(auction.views / 1000).toFixed(1)}k` : auction.views}</span>
        </div>

        <Link href={`/auction/${auction.id}`} className="mt-1.5 line-clamp-2 font-display text-[17px] font-semibold leading-snug text-ink-900 transition-colors group-hover:text-gold-800">
          {auction.title}
        </Link>

        <div className="mt-3 flex items-end justify-between gap-3 border-t border-border/70 pt-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
              {isUpcoming ? "Starting price" : isEnded ? (auction.outcome === "sold" ? "Hammer price" : "Highest bid") : "Current bid"}
            </p>
            <p className="tnum mt-0.5 text-[19px] font-bold leading-none text-ink-950">
              {formatMoney(isUpcoming ? auction.startingPrice : isEnded && auction.outcome === "sold" && auction.winningBid ? auction.winningBid : auction.currentBid || auction.startingPrice, currency)}
            </p>
            <p className="mt-1 text-[11px] text-ink-400">
              {auction.bidCount > 0 ? `${auction.bidCount} bid${auction.bidCount === 1 ? "" : "s"}` : "No bids yet"} · Start {formatMoney(auction.startingPrice, currency, { compact: true })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
              {isLive ? "Closes in" : isUpcoming ? "Opens in" : "Closed"}
            </p>
            <div className="mt-1 flex justify-end text-[13px]">
              {isEnded ? (
                <span className="text-ink-400">{new Date(auction.endAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
              ) : (
                <Countdown to={isUpcoming ? auction.startAt : auction.endAt} variant="compact" />
              )}
            </div>
          </div>
        </div>

        <Button asChild variant={isLive ? "default" : "outline"} size="sm" className="mt-3.5 w-full">
          <Link href={`/auction/${auction.id}`}>
            {isLive ? "Place a bid" : isUpcoming ? "View lot" : "View result"} <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    </article>
  );
}

/** Plain (non-hook) lookup — safe to call inside loops and callbacks. */
export function categoryLabel(categories: { id: string; name: string }[], id: string | undefined) {
  return categories.find((c) => c.id === id)?.name ?? "Collectibles";
}

/** Hook convenience wrapper for use at the top level of a component. */
export function useCategoryLabel(id: string | undefined) {
  const categories = useAppStore((s) => s.categories);
  return categoryLabel(categories, id);
}

