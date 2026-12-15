"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bell, ChevronRight, Gavel, Heart, Info, Minus, Plus, RefreshCw, ShieldCheck, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { formatMoney, cn, formatDateTimeShort, roundBid } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { SmartImage } from "@/components/shared/smart-image";

export function BidPanel({ auctionId }: { auctionId: string }) {
  const router = useRouter();
  const auction = useAppStore((s) => s.auctions.find((a) => a.id === auctionId));
  const bids = useAppStore((s) => s.bids);
  const session = useAppStore((s) => s.session);
  const watchlist = useAppStore((s) => s.watchlist);
  const toggleWatch = useAppStore((s) => s.toggleWatch);
  const placeBid = useAppStore((s) => s.placeBid);
  const currency = useCurrency();
  const actor = useCurrentActor();

  const [open, setOpen] = React.useState(false);
  const [amount, setAmount] = React.useState("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [justPlaced, setJustPlaced] = React.useState<number | null>(null);

  if (!auction) return null;

  const isLive = auction.status === "live";
  const isUpcoming = auction.status === "upcoming";
  const isEnded = auction.status === "ended";
  const auctionBids = bids.filter((b) => b.auctionId === auctionId && b.status !== "retracted").sort((a, b) => b.amount - a.amount);
  const leader = isLive ? auctionBids.find((b) => b.status === "leading") ?? auctionBids[0] : undefined;
  const iAmLeader = Boolean(session?.kind === "bidder" && leader && leader.bidderId === session.id);
  const isBidder = session?.kind === "bidder";
  const watch = isBidder ? ((watchlist as Record<string, string[]>)[session!.id] ?? []).includes(auctionId) : false;
  const minNext = auction.bidCount === 0 ? auction.startingPrice : auction.currentBid + auction.minIncrement;
  const reserveMet = auction.currentBid >= auction.reservePrice && auction.bidCount > 0;
  const endedTime = new Date(auction.endAt).getTime() <= Date.now();

  const suggested = [minNext, minNext + auction.minIncrement, minNext + auction.minIncrement * 3];

  const openModal = (prefill?: number) => {
    if (!session) {
      toast.error("Sign in to place a bid", { description: "Use a bidder demo account — it takes one click.", action: { label: "Sign in", onClick: () => router.push(`/login?next=/auction/${auctionId}`) } });
      return;
    }
    if (!isBidder) {
      toast.error("Only bidder accounts can bid", { description: `You are signed in as ${actor.roleLabel}.` });
      return;
    }
    if (session.kind === "bidder") {
      const u = useAppStore.getState().users.find((x) => x.id === session.id);
      if (u && u.status !== "active") {
        toast.error("Your account is not active", { description: "Contact the concierge desk to reactivate bidding." });
        return;
      }
    }
    setError(null);
    setAmount(String(prefill ?? minNext));
    setNote("");
    setOpen(true);
  };

  const validate = (raw: string): string | null => {
    const n = Number(raw.replace(/[,\s]/g, ""));
    if (!raw.trim()) return "Enter a bid amount";
    if (!Number.isFinite(n) || n <= 0) return "Enter a valid amount";
    if (!Number.isInteger(n)) return "Bids must be in whole rupees";
    if (n < minNext) return `Minimum bid is ${formatMoney(minNext, currency)} (current bid + increment)`;
    if (n > 500000000) return "For bids above ₹50 Cr, contact the concierge desk";
    if (leader && leader.bidderId === session?.id) return "You are already the leading bidder";
    return null;
  };

  const submit = async () => {
    const err = validate(amount);
    if (err) {
      setError(err);
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 650));
    const n = Number(amount.replace(/[,\s]/g, ""));
    const res = placeBid(auctionId, n, note.trim() || undefined);
    setSubmitting(false);
    if (res.ok) {
      setJustPlaced(n);
      setOpen(false);
      toast.success(res.message, { description: "This is a simulated bid — no payment is taken." });
    } else {
      setError(res.message);
    }
  };

  const toggle = () => {
    if (!session || session.kind !== "bidder") {
      toast.error("Sign in as a bidder to save lots");
      return;
    }
    const res = toggleWatch(auctionId);
    if (res.ok) toast.success(res.message);
  };

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {/* Status header */}
        <div className="flex items-center justify-between gap-3 border-b border-border bg-paper-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            {isLive && (
              <Badge variant="live" className="border-transparent bg-[#b3261e] text-white">
                <span className="size-1.5 animate-[pulse-dot_1.8s_ease-in-out_infinite] rounded-full bg-white" /> Live auction
              </Badge>
            )}
            {isUpcoming && <Badge variant="info">Opens {formatDateTimeShort(auction.startAt)}</Badge>}
            {isEnded && auction.outcome === "sold" && <Badge variant="gold" className="border-transparent bg-gold-500 text-ink-950">Sold · {auction.winningBid ? formatMoney(auction.winningBid, currency) : ""}</Badge>}
            {isEnded && auction.outcome === "unsold" && <Badge variant="muted">Unsold — reserve not met</Badge>}
            {(auction.status === "paused" || auction.status === "cancelled") && <Badge variant="warning">{auction.status === "paused" ? "Auction paused" : "Auction cancelled"}</Badge>}
            {auction.auctionType !== "Standard" && <Badge variant="outline">{auction.auctionType === "No Reserve" ? "No reserve" : "Reserve"}</Badge>}
          </div>
          <button
            onClick={toggle}
            className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer", watch ? "bg-gold-500 text-ink-950" : "text-ink-600 hover:bg-paper-200")}
            aria-pressed={watch}
          >
            <Heart className={cn("size-4", watch && "fill-current")} /> {watch ? "Watching" : "Watch"}
          </button>
        </div>

        <div className="px-5 pt-5 pb-6">
          {/* Price */}
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="label-caps">
                {isUpcoming ? "Starting price" : isEnded ? (auction.outcome === "sold" ? "Hammer price" : "Highest bid received") : iAmLeader ? "Current bid · you are leading" : "Current bid"}
              </p>
              <p className={cn("tnum mt-1 font-display text-[38px] font-bold leading-none tracking-tight", iAmLeader ? "text-[#17603c]" : "text-ink-950")}>
                {formatMoney(isUpcoming ? auction.startingPrice : isEnded && auction.outcome === "sold" && auction.winningBid ? auction.winningBid : auction.currentBid || auction.startingPrice, currency)}
              </p>
              <p className="mt-2 text-[13px] text-ink-500">
                {auction.bidCount > 0 ? (
                  <><span className="font-semibold text-ink-800">{auction.bidCount}</span> bid{auction.bidCount === 1 ? "" : "s"} · Starting price {formatMoney(auction.startingPrice, currency)}</>
                ) : (
                  <>No bids yet · Starting price {formatMoney(auction.startingPrice, currency)}</>
                )}
              </p>
            </div>
            {isLive && (
              <div className="shrink-0 text-right">
                <p className="label-caps">Closes</p>
                <p className="mt-1 text-[13px] font-medium text-ink-800">{formatDateTimeShort(auction.endAt)}</p>
              </div>
            )}
          </div>

          {/* Leader state */}
          {isLive && iAmLeader && (
            <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#bfdfca] bg-[#eef8f1] px-3.5 py-3 text-[13px] text-[#17603c]">
              <UserCheck className="mt-0.5 size-4 shrink-0" />
              <p><span className="font-semibold">You are the leading bidder.</span> We&apos;ll notify you if another bidder overtakes you.</p>
            </div>
          )}
          {isLive && !iAmLeader && auction.bidCount > 0 && !reserveMet && (
            <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#ecd3a4] bg-[#fbf3e2] px-3.5 py-3 text-[13px] text-[#85520d]">
              <Info className="mt-0.5 size-4 shrink-0" />
              <p>Reserve price is not yet met. The lot may remain unsold at close.</p>
            </div>
          )}
          {isLive && iAmLeader && auction.bidCount > 0 && !reserveMet && (
            <div className="mt-3 flex items-start gap-2.5 rounded-md border border-[#ecd3a4] bg-[#fbf3e2] px-3.5 py-3 text-[13px] text-[#85520d]">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p>You are leading, but the reserve is not yet met. The seller is not obliged to sell below reserve.</p>
            </div>
          )}

          {/* Bid ladder */}
          {isLive && (
            <>
              <div className="mt-5 flex items-center justify-between rounded-md border border-border bg-paper-50 px-3.5 py-2.5 text-[13px]">
                <span className="text-ink-500">Minimum next bid</span>
                <span className="tnum font-semibold text-ink-900">{formatMoney(minNext, currency)}</span>
              </div>

              <Button
                variant="gold"
                size="lg"
                className="mt-3 h-12 w-full text-[15px]"
                onClick={() => openModal()}
                disabled={endedTime || (iAmLeader && auction.bidCount > 0)}
              >
                <Gavel /> {endedTime ? "Auction closed" : iAmLeader ? "You are leading" : `Place a bid · ${formatMoney(minNext, currency)}`}
              </Button>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {suggested.slice(1).map((v) => (
                  <button
                    key={v}
                    onClick={() => openModal(v)}
                    disabled={iAmLeader}
                    className="tnum rounded-md border border-border bg-white px-2 py-2 text-[12.5px] font-semibold text-ink-700 transition-colors hover:border-gold-400 hover:text-gold-800 disabled:opacity-45 disabled:hover:border-border cursor-pointer"
                  >
                    {formatMoney(v, currency)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-center text-[11px] text-ink-400">Bid increment for this lot: {formatMoney(auction.minIncrement, currency)}</p>

              <p className="mt-4 flex items-start gap-2 rounded-md bg-paper-100 px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-500">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-gold-600" />
                Simulated bidding for demonstration. Bids are binding in a live sale; a buyer&apos;s premium of 12% (incl. GST) applies on a win.
              </p>
            </>
          )}

          {isUpcoming && (
            <div className="mt-5">
              <div className="flex items-center justify-between rounded-md border border-border bg-paper-50 px-3.5 py-2.5 text-[13px]">
                <span className="text-ink-500">Bidding opens</span>
                <span className="font-semibold text-ink-900">{formatDateTimeShort(auction.startAt)}</span>
              </div>
              <Button variant="outline" size="lg" className="mt-3 h-12 w-full" onClick={toggle}>
                <Bell /> {watch ? "You will be reminded when bidding opens" : "Notify me when bidding opens"}
              </Button>
              <p className="mt-2 text-center text-[11px] text-ink-400">Watch this lot to receive a reminder before it opens.</p>
            </div>
          )}

          {isEnded && (
            <div className="mt-5 space-y-3">
              {auction.outcome === "sold" ? (
                <div className="rounded-md border border-gold-200 bg-gold-50 px-4 py-3">
                  <p className="label-caps !text-gold-800">Result</p>
                  <p className="mt-1 text-[13.5px] text-ink-800">
                    Sold to <span className="font-semibold">{auction.winnerId === session?.id ? "you" : auction.winnerName ?? "the highest bidder"}</span> for{" "}
                    <span className="tnum font-semibold">{formatMoney(auction.winningBid ?? auction.currentBid, currency)}</span> on {formatDateTimeShort(auction.endAt)}.
                  </p>
                </div>
              ) : (
                <div className="rounded-md border border-border bg-paper-100 px-4 py-3 text-[13.5px] text-ink-600">
                  This lot closed on {formatDateTimeShort(auction.endAt)} without meeting its reserve price.
                </div>
              )}
              {session?.kind === "bidder" && auction.winnerId === session.id && (
                <Button asChild variant="gold" size="lg" className="w-full">
                  <Link href="/user/won">Complete checkout <ChevronRight /></Link>
                </Button>
              )}
              <Button variant="outline" size="lg" className="w-full" onClick={toggle}>
                <Heart className={cn(watch && "fill-current")} /> {watch ? "Watching this lot" : "Watch similar lots"}
              </Button>
            </div>
          )}
        </div>

        {/* Seller strip */}
        <SellerStrip sellerId={auction.sellerId} />
      </div>

      {/* Bid modal */}
      <Dialog open={open} onOpenChange={(v) => (!submitting ? setOpen(v) : undefined)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Place your bid</DialogTitle>
            <DialogDescription>Confirm your maximum bid for this lot. Bids are binding once placed.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="flex gap-3 rounded-md border border-border bg-paper-50 p-3">
              <span className="relative block size-16 shrink-0 overflow-hidden rounded-md bg-ink-900">
                <SmartImage src={auction.images[0]} alt={auction.title} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Lot {auction.lotRef}</p>
                <p className="line-clamp-1 font-display text-[15px] font-semibold text-ink-900">{auction.title}</p>
                <p className="mt-0.5 text-[12.5px] text-ink-500">Current bid {formatMoney(auction.currentBid || auction.startingPrice, currency)} · {auction.bidCount} bids</p>
              </div>
            </div>

            <div>
              <Label htmlFor="bid-amount">Your bid (₹)</Label>
              <div className="mt-1.5 flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" onClick={() => setAmount((v) => String(Math.max(minNext, (Number(v.replace(/[^\d]/g, "")) || 0) - auction.minIncrement)))} aria-label="Decrease bid">
                  <Minus />
                </Button>
                <Input
                  id="bid-amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => { setAmount(e.target.value.replace(/[^\d]/g, "")); setError(null); }}
                  className="tnum h-12 text-center text-lg font-semibold"
                  aria-invalid={!!error}
                  autoFocus
                />
                <Button type="button" variant="outline" size="icon" onClick={() => setAmount((v) => String((Number(v.replace(/[^\d]/g, "")) || 0) + auction.minIncrement))} aria-label="Increase bid">
                  <Plus />
                </Button>
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px] text-ink-500">
                <span>Minimum bid <span className="tnum font-semibold text-ink-800">{formatMoney(minNext, currency)}</span></span>
                <button type="button" className="font-medium text-gold-700 hover:underline cursor-pointer" onClick={() => { setAmount(String(roundBid(minNext, auction.minIncrement))); setError(null); }}>
                  Reset to minimum
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {suggested.map((v, i) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => { setAmount(String(v)); setError(null); }}
                  className={cn(
                    "tnum rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                    Number(amount) === v ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border bg-white text-ink-600 hover:border-gold-300",
                  )}
                >
                  {i === 0 ? "Min " : i === 1 ? "+1 inc " : "+3 inc "}{formatMoney(v, currency)}
                </button>
              ))}
            </div>

            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-md border border-[#f3c2bd] bg-[#fdf1ef] px-3 py-2.5 text-[13px] font-medium text-[#a3241c]">
                <X className="mt-0.5 size-4 shrink-0" /> {error}
              </p>
            )}

            <div className="rounded-md border border-border bg-white p-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-ink-500">Your bid</span>
                <span className="tnum font-semibold text-ink-900">{formatMoney(Number(amount.replace(/[^\d]/g, "")) || 0, currency)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-ink-500">Buyer&apos;s premium if you win (12%)</span>
                <span className="tnum text-ink-700">{formatMoney(Math.round((Number(amount.replace(/[^\d]/g, "")) || 0) * 0.12), currency)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                <span className="font-medium text-ink-800">Total payable on a win</span>
                <span className="tnum font-bold text-ink-950">{formatMoney(Math.round((Number(amount.replace(/[^\d]/g, "")) || 0) * 1.12), currency)}</span>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>Cancel</Button>
            <Button variant="gold" onClick={submit} disabled={submitting}>
              {submitting ? (<><RefreshCw className="animate-spin" /> Placing bid…</>) : (<><Gavel /> Confirm bid</>)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {justPlaced !== null && (
        <span className="sr-only" aria-live="polite">Bid of {formatMoney(justPlaced, currency)} placed</span>
      )}
    </>
  );
}

function SellerStrip({ sellerId }: { sellerId: string }) {
  const seller = useAppStore((s) => s.sellers.find((x) => x.id === sellerId));
  const activeLots = useAppStore((s) => s.auctions.filter((a) => a.sellerId === sellerId && a.status === "live").length);
  if (!seller) return null;
  return (
    <div className="flex items-center gap-3 border-t border-border bg-paper-50 px-5 py-4">
      <span
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
        style={{ background: `linear-gradient(140deg, hsl(${seller.hue} 34% 46%), hsl(${(seller.hue + 28) % 360} 30% 30%))` }}
      >
        {seller.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
          <span className="truncate">{seller.name}</span>
          {seller.verification === "verified" && <ShieldCheck className="size-3.5 shrink-0 text-[#1e7a4e]" aria-label="Verified seller" />}
        </p>
        <p className="truncate text-[12px] text-ink-500">{seller.city}, {seller.state} · {activeLots} live lot{activeLots === 1 ? "" : "s"} · ★ {seller.rating.toFixed(1)}</p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link href={`/auctions?q=${encodeURIComponent(seller.name)}`}>More lots</Link>
      </Button>
    </div>
  );
}

export function BidHistoryTable({ auctionId }: { auctionId: string }) {
  const bids = useAppStore((s) => s.bids);
  const session = useAppStore((s) => s.session);
  const currency = useCurrency();
  const [showAll, setShowAll] = React.useState(false);

  const all = bids
    .filter((b) => b.auctionId === auctionId)
    .sort((a, b) => +new Date(b.placedAt) - +new Date(a.placedAt));
  const visible = showAll ? all : all.slice(0, 8);

  const mask = (name: string, bidderId: string) => {
    if (session?.kind === "bidder" && bidderId === session.id) return "You";
    const parts = name.split(" ");
    return `${parts[0]} ${parts[1] ? `${parts[1][0]}.` : ""}`.trim();
  };

  let lastAmount = Number.POSITIVE_INFINITY;
  const rows = all.map((b) => {
    const auto = b.amount > lastAmount; // out-of-order amounts indicate an auto/proxy style increment
    lastAmount = b.amount;
    return { ...b, proxy: auto };
  });
  const rowById = new Map(rows.map((r) => [r.id, r]));

  if (all.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-paper-50 px-6 py-10 text-center">
        <Gavel className="mx-auto size-6 text-ink-300" />
        <p className="mt-2 text-[14px] font-semibold text-ink-800">No bids yet</p>
        <p className="mt-1 text-[13px] text-ink-500">Be the first to bid — the opening bid is the starting price.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-paper-50 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                <th className="px-4 py-2.5">#</th>
                <th className="px-4 py-2.5">Bidder</th>
                <th className="px-4 py-2.5 text-right">Bid amount</th>
                <th className="px-4 py-2.5">Date &amp; time (IST)</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((b, i) => {
                const r = rowById.get(b.id)!;
                const isMe = session?.kind === "bidder" && b.bidderId === session.id;
                return (
                  <tr key={b.id} className={cn("border-b border-border/70 last:border-0", isMe && "bg-gold-50/60")}>
                    <td className="tnum px-4 py-3 text-ink-400">{String(i + 1).padStart(2, "0")}</td>
                    <td className="px-4 py-3">
                      <span className={cn("font-medium", isMe ? "text-gold-900" : "text-ink-800")}>{mask(b.bidderName, b.bidderId)}</span>
                      {i === 0 && <Badge variant="gold" className="ml-2">Top bid</Badge>}
                      {r.proxy && i > 0 && <Badge variant="outline" className="ml-2">Auto</Badge>}
                    </td>
                    <td className="tnum px-4 py-3 text-right font-semibold text-ink-900">{formatMoney(b.amount, currency)}</td>
                    <td className="px-4 py-3 text-[13px] text-ink-500">{formatDateTimeShort(b.placedAt)}</td>
                    <td className="px-4 py-3">
                      <BidStatusChip status={b.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {all.length > 8 && (
        <div className="mt-3 text-center">
          <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer bids" : `Show all ${all.length} bids`}
          </Button>
        </div>
      )}
    </div>
  );
}

function BidStatusChip({ status }: { status: string }) {
  if (status === "leading") return <Badge variant="success">Leading</Badge>;
  if (status === "outbid") return <Badge variant="muted">Outbid</Badge>;
  if (status === "won") return <Badge variant="gold">Winning bid</Badge>;
  if (status === "lost") return <Badge variant="muted">Ended</Badge>;
  if (status === "retracted") return <Badge variant="outline">Retracted</Badge>;
  return <Badge variant="muted">{status}</Badge>;
}
