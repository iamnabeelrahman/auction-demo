"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown, CreditCard, Download, Landmark, Lock, MapPin, Package, ReceiptText, ShieldCheck, Truck, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useBidderSummary, useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { downloadCsv, Panel } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDate, formatDateTimeShort, formatMoney, cn } from "@/lib/utils";
import { BUYER_PREMIUM_PCT } from "@/lib/constants";

const PAY_METHODS = ["UPI", "NEFT", "Card", "Net Banking", "Wallet"] as const;

export default function WonAuctionsPage() {
  const actor = useCurrentActor();
  const userId = actor.kind === "bidder" ? actor.id : undefined;
  const currency = useCurrency();
  const { rows } = useBidderSummary(userId);
  const orders = useAppStore((s) => s.orders);
  const payOrder = useAppStore((s) => s.payOrder);
  const won = rows.filter((r) => r.status === "won");

  const [checkout, setCheckout] = React.useState<string | null>(null);
  const [method, setMethod] = React.useState<(typeof PAY_METHODS)[number]>("UPI");
  const [address, setAddress] = React.useState("");
  const [addressError, setAddressError] = React.useState(false);
  const [processing, setProcessing] = React.useState(false);

  const checkoutRow = won.find((r) => r.auction.id === checkout) ?? null;
  const checkoutOrder = checkoutRow ? orders.find((o) => o.auctionId === checkoutRow.auction.id && o.buyerId === userId) : undefined;

  const openCheckout = (auctionId: string, defaultAddress: string, shippingAddress: string) => {
    setCheckout(auctionId);
    setAddress(shippingAddress || defaultAddress);
    setAddressError(false);
    setMethod("UPI");
  };

  const submitPayment = async () => {
    if (!checkoutOrder) return;
    if (address.trim().length < 12) { setAddressError(true); toast.error("Please enter a complete delivery address"); return; }
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 900));
    const res = payOrder(checkoutOrder.id, method);
    setProcessing(false);
    if (res.ok) {
      toast.success("Payment successful", { description: `${formatMoney(checkoutOrder.amount, currency)} paid via ${method}. Order ${checkoutOrder.ref}.` });
      setCheckout(null);
    } else {
      toast.error(res.message);
    }
  };

  const exportWins = () => {
    downloadCsv("darbar-won-auctions.csv", [
      ["Auction", "Lot Ref", "Winning bid (INR)", "Buyer premium (INR)", "Total (INR)", "Order status", "Closed"],
      ...won.map((r) => {
        const o = orders.find((x) => x.auctionId === r.auction.id && x.buyerId === userId);
        const bid = r.auction.winningBid ?? r.myHighest;
        return [r.auction.title, r.auction.lotRef, bid, o?.buyerPremium ?? Math.round(bid * BUYER_PREMIUM_PCT / 100), o?.amount ?? Math.round(bid * (1 + BUYER_PREMIUM_PCT / 100)), o?.status ?? "pending", r.auction.endAt];
      }),
    ]);
    toast.success("CSV exported");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Won auctions"
        title="Won lots & checkout"
        description={`Winning bids are payable within 7 days. A buyer's premium of ${BUYER_PREMIUM_PCT}% (inclusive of GST) applies to every lot.`}
        actions={<Button variant="outline" size="sm" onClick={exportWins} disabled={won.length === 0}><Download /> Export CSV</Button>}
      />

      {won.length === 0 ? (
        <EmptyState
          icon={<Trophy />}
          title="No wins yet"
          description="When the hammer falls in your favour, your lot will appear here with a secure checkout."
          action={<Button asChild size="sm"><Link href="/auctions?status=live">Browse live auctions</Link></Button>}
        />
      ) : (
        <div className="space-y-5">
          {won.map((r) => {
            const a = r.auction;
            const order = orders.find((o) => o.auctionId === a.id && o.buyerId === userId);
            const hammer = a.winningBid ?? r.myHighest;
            const premium = order?.buyerPremium ?? Math.round(hammer * BUYER_PREMIUM_PCT / 100);
            const total = hammer + premium;
            const paid = order && order.status !== "pending_payment";
            return (
              <article key={a.id} className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
                <div className="grid gap-0 lg:grid-cols-[260px_1fr]">
                  <Link href={`/auction/${a.id}`} className="relative block h-52 bg-ink-900 lg:h-full">
                    <SmartImage src={a.images[0]} alt={a.title} />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3"><Badge className="border-transparent bg-gold-500 text-ink-950"><Trophy className="size-3" /> Won</Badge></span>
                    <span className="absolute bottom-3 left-3 font-mono text-[11px] tracking-wider text-paper-100/90">LOT {a.lotRef}</span>
                  </Link>

                  <div className="flex flex-col p-5 lg:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">Closed {formatDateTimeShort(a.endAt)}</p>
                        <Link href={`/auction/${a.id}`} className="mt-1 block font-display text-[21px] font-semibold leading-snug text-ink-900 hover:text-gold-800">{a.title}</Link>
                        <p className="mt-1 text-[12.5px] text-ink-500">{a.subtitle}</p>
                      </div>
                      {order && <StatusBadge status={order.status} className="shrink-0" />}
                    </div>

                    {/* Breakdown */}
                    <div className="mt-5 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
                      <div className="bg-paper-50 px-4 py-3">
                        <p className="label-caps">Hammer price</p>
                        <p className="tnum mt-1 text-[16px] font-semibold text-ink-900">{formatMoney(hammer, currency)}</p>
                      </div>
                      <div className="bg-paper-50 px-4 py-3">
                        <p className="label-caps">Buyer&apos;s premium ({BUYER_PREMIUM_PCT}%)</p>
                        <p className="tnum mt-1 text-[16px] font-semibold text-ink-900">{formatMoney(premium, currency)}</p>
                      </div>
                      <div className="bg-gold-50 px-4 py-3">
                        <p className="label-caps text-gold-800">Total payable</p>
                        <p className="tnum mt-1 text-[17px] font-bold text-ink-950">{formatMoney(total, currency)}</p>
                      </div>
                      <div className="bg-paper-50 px-4 py-3">
                        <p className="label-caps">Order ref</p>
                        <p className="mt-1 font-mono text-[13px] font-semibold text-ink-800">{order?.ref ?? "—"}</p>
                      </div>
                    </div>

                    {paid && order ? (
                      <div className="mt-5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-500">Fulfilment timeline</p>
                          {order.trackingId && <span className="font-mono text-[11px] text-ink-500">Tracking {order.trackingId}</span>}
                        </div>
                        <ol className="mt-3 grid gap-2 sm:grid-cols-5">
                          {["Pending payment", "Paid", "Processing", "Shipped", "Delivered"].map((step, i) => {
                            const orderIdx = ["pending_payment", "paid", "processing", "shipped", "delivered"].indexOf(order.status);
                            const done = order.status !== "cancelled" && i <= orderIdx;
                            return (
                              <li key={step} className={cn("rounded-md border px-3 py-2", done ? "border-[#bfdfca] bg-[#eef8f1]" : "border-border bg-paper-50")}>
                                <span className={cn("flex size-5 items-center justify-center rounded-full text-[10px] font-bold", done ? "bg-[#17603c] text-white" : "bg-ink-200 text-ink-600")}>
                                  {done ? <Check className="size-3" /> : i + 1}
                                </span>
                                <p className={cn("mt-1.5 text-[12px] font-semibold", done ? "text-[#17603c]" : "text-ink-500")}>{step}</p>
                              </li>
                            );
                          })}
                        </ol>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <Button asChild variant="outline" size="sm"><Link href={`/auction/${a.id}`}>View lot</Link></Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              downloadCsv(`${order.ref}-receipt.csv`, [
                                ["Darbar Auctions — Order receipt"],
                                ["Order reference", order.ref], ["Lot", a.title], ["Lot ref", a.lotRef],
                                ["Hammer price (INR)", hammer], ["Buyer premium (INR)", premium], ["Total (INR)", total],
                                ["Status", order.status], ["Delivery address", order.shippingAddress],
                              ]);
                              toast.success("Receipt downloaded", { description: `${order.ref}.csv saved to your downloads.` });
                            }}
                          >
                            <ReceiptText className="size-4" /> Download receipt
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold-300 bg-gold-50/80 px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          <CreditCard className="mt-0.5 size-4.5 shrink-0 text-gold-700" />
                          <div>
                            <p className="text-[13px] font-semibold text-ink-900">Payment pending — due within 7 days</p>
                            <p className="mt-0.5 text-[12px] text-ink-600">Pay via UPI, NEFT, card or net banking. Funds are held in escrow until you confirm receipt.</p>
                          </div>
                        </div>
                        <Button variant="gold" size="sm" onClick={() => openCheckout(a.id, actor.user?.address ?? "", order?.shippingAddress ?? "")}>
                          Pay {formatMoney(total, currency)} <ChevronDown className="size-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Checkout modal */}
      <Dialog open={!!checkoutRow} onOpenChange={(o) => { if (!o && !processing) setCheckout(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Complete checkout</DialogTitle>
            <DialogDescription>Secure simulated payment — no real money moves in this prototype.</DialogDescription>
          </DialogHeader>
          {checkoutRow && checkoutOrder && (
            <>
              <DialogBody className="space-y-5">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-paper-50 p-3">
                  <span className="relative block h-14 w-18 shrink-0 overflow-hidden rounded-md bg-ink-900">
                    <SmartImage src={checkoutRow.auction.images[0]} alt="" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink-900">{checkoutRow.auction.title}</p>
                    <p className="text-[11.5px] text-ink-500">Lot {checkoutRow.auction.lotRef} · Order {checkoutOrder.ref}</p>
                  </div>
                  <div className="text-right">
                    <p className="label-caps">Total</p>
                    <p className="tnum text-[16px] font-bold text-ink-950">{formatMoney(checkoutOrder.amount, currency)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[12.5px]">
                  <div className="rounded-md border border-border px-3 py-2">
                    <p className="text-ink-500">Hammer price</p>
                    <p className="tnum mt-0.5 font-semibold text-ink-900">{formatMoney(checkoutOrder.amount - checkoutOrder.buyerPremium, currency)}</p>
                  </div>
                  <div className="rounded-md border border-border px-3 py-2">
                    <p className="text-ink-500">Buyer&apos;s premium</p>
                    <p className="tnum mt-0.5 font-semibold text-ink-900">{formatMoney(checkoutOrder.buyerPremium, currency)}</p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-500">Payment method</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {PAY_METHODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={cn(
                          "rounded-md border px-2 py-2 text-[12.5px] font-semibold transition-colors cursor-pointer",
                          method === m ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border bg-white text-ink-600 hover:border-gold-300",
                        )}
                        aria-pressed={method === m}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  {method === "UPI" && (
                    <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-500"><Lock className="size-3.5" /> A collect request will be raised to your registered UPI ID.</p>
                  )}
                  {method === "NEFT" && (
                    <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-500"><Landmark className="size-3.5" /> Account details are shared on the tax invoice raised against this order.</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ship-address" className={cn("mb-2 block text-[12px] font-semibold uppercase tracking-[0.1em]", addressError ? "text-[#a3241c]" : "text-ink-500")}>
                    <MapPin className="mr-1 inline size-3.5" /> Delivery address
                  </label>
                  <textarea
                    id="ship-address"
                    value={address}
                    onChange={(e) => { setAddress(e.target.value); setAddressError(false); }}
                    rows={3}
                    className={cn("w-full rounded-md border bg-white px-3 py-2 text-sm outline-none focus:border-gold-500", addressError ? "border-[#c2281f]" : "border-input")}
                    placeholder="Flat, building, street, city, PIN"
                  />
                  {addressError && <p className="mt-1 text-[12px] font-medium text-[#a3241c]">Please enter a complete delivery address.</p>}
                </div>

                <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-500">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-700" />
                  Funds are held in escrow until you confirm receipt. Insured delivery is arranged within 3–5 working days of clearance.
                </p>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCheckout(null)} disabled={processing}>Cancel</Button>
                <Button variant="gold" onClick={submitPayment} disabled={processing}>
                  {processing ? "Processing payment…" : `Pay ${formatMoney(checkoutOrder.amount, currency)}`}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Info cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, t: "Escrow protection", d: "Payment is released to the seller only after you confirm delivery." },
          { icon: Truck, t: "Insured delivery", d: "Specialist handling, tracked and insured across India. Collection by appointment is also available." },
          { icon: Package, t: "7-day payment window", d: "Unpaid lots after 7 days may be cancelled and the lot offered to the underbidder." },
        ].map((f) => (
          <div key={f.t} className="flex gap-3 rounded-lg border border-border bg-card p-4">
            <f.icon className="mt-0.5 size-5 shrink-0 text-gold-700" />
            <div>
              <p className="text-[13.5px] font-semibold text-ink-900">{f.t}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{f.d}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
