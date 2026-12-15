"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Boxes, Clock3, FileClock, Gavel, HandCoins, Hourglass, IndianRupee, Plus, TrendingUp, Wallet } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { formatMoney, formatDateTimeShort, cn } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel } from "@/components/dashboards/widgets";
import { AreaTrendChart, BarsChart, DonutChart } from "@/components/charts/chart-kit";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function SellerOverviewPage() {
  const actor = useCurrentActor();
  const seller = actor.seller;
  const sellerId = seller?.id;
  const currency = useCurrency();
  const auctions = useAppStore((s) => s.auctions);
  const orders = useAppStore((s) => s.orders);
  const transactions = useAppStore((s) => s.transactions);
  const requests = useAppStore((s) => s.requests);
  const bids = useAppStore((s) => s.bids);

  const mine = React.useMemo(() => auctions.filter((a) => a.sellerId === sellerId), [auctions, sellerId]);
  const live = mine.filter((a) => a.status === "live");
  const upcoming = mine.filter((a) => a.status === "upcoming");
  const completed = mine.filter((a) => a.status === "ended");
  const sold = completed.filter((a) => a.outcome === "sold");
  const myOrders = React.useMemo(() => orders.filter((o) => o.sellerId === sellerId), [orders, sellerId]);
  const myTx = React.useMemo(() => transactions.filter((t) => t.userId === sellerId), [transactions, sellerId]);
  const myRequests = React.useMemo(() => requests.filter((r) => r.sellerId === sellerId), [requests, sellerId]);

  const commissionRate = seller?.commissionRate ?? 8;
  const grossSales = sold.reduce((s, a) => s + (a.winningBid ?? 0), 0);
  const commission = Math.round(grossSales * commissionRate / 100);
  const netEarnings = grossSales - commission;
  const pendingSettlement = myTx.filter((t) => t.status === "pending" && t.type === "Seller Payout").reduce((s, t) => s + Math.abs(t.amount), 0);
  const paidOut = myTx.filter((t) => t.status === "completed" && t.type === "Seller Payout").reduce((s, t) => s + Math.abs(t.amount), 0);

  const counts = myOrders.reduce<Record<string, number>>((acc, o) => { acc[o.status] = (acc[o.status] ?? 0) + 1; return acc; }, {});
  const bidActivity = React.useMemo(() => mine.flatMap((a) => bids.filter((b) => b.auctionId === a.id).map((b) => ({ ...b, title: a.title, lotRef: a.lotRef }))).sort((a, b) => +new Date(b.placedAt) - +new Date(a.placedAt)).slice(0, 8), [mine, bids]);

  // Monthly sales (last 6 months) from transactions
  const monthly = React.useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const next = new Date(now.getFullYear(), now.getMonth() - (5 - i) + 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      const settled = myTx.filter((t) => t.status === "completed" && t.type === "Seller Payout" && +new Date(t.date) >= +d && +new Date(t.date) < +next).reduce((s, t) => s + Math.abs(t.amount), 0);
      const hammer = sold.filter((a) => +new Date(a.endAt) >= +d && +new Date(a.endAt) < +next).reduce((s, a) => s + (a.winningBid ?? 0), 0);
      return { label, hammer, settled };
    });
  }, [myTx, sold]);

  const topLots = [...myOrders].sort((a, b) => b.amount - a.amount).slice(0, 4);

  if (!seller) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seller overview"
        title={`Good day, ${seller.ownerName.split(" ")[0]}`}
        description={`${seller.name} · ${seller.specialisation} · Commission ${commissionRate}%`}
        actions={
          <>
            <Button asChild variant="outline" size="sm"><Link href="/seller/requests"><Plus /> New auction request</Link></Button>
            <Button asChild variant="dark" size="sm"><Link href="/seller/auctions">Manage auctions <ArrowRight /></Link></Button>
          </>
        }
      />

      {seller.verification !== "verified" && (
        <div className="rounded-xl border border-gold-300 bg-gold-50 px-5 py-4 text-[13px] text-ink-700">
          <p className="font-semibold text-ink-900">Verification {seller.verification}</p>
          <p className="mt-0.5">{seller.verificationNote ?? "Our onboarding desk will contact you for documents. Payouts are on hold until verification completes."}</p>
        </div>
      )}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total listings" value={String(mine.length)} icon={Gavel} accent="gold" hint={`${live.length} live · ${upcoming.length} upcoming`} href="/seller/auctions" />
        <MetricCard label="Live auctions" value={String(live.length)} icon={TrendingUp} accent="green" hint={`${live.reduce((s, a) => s + a.bidCount, 0)} bids so far`} href="/seller/auctions?status=live" />
        <MetricCard label="Completed" value={String(completed.length)} icon={BadgeCheck} accent="ink" hint={`${sold.length} sold · ${completed.length - sold.length} unsold`} href="/seller/auctions?status=ended" />
        <MetricCard label="Total sales (gross)" value={formatMoney(grossSales, currency, { compact: true })} icon={IndianRupee} accent="gold" hint="hammer value, sold lots" href="/seller/earnings" />
        <MetricCard label="Net earnings" value={formatMoney(netEarnings, currency, { compact: true })} icon={Wallet} accent="green" hint={`after ${commissionRate}% commission`} href="/seller/earnings" />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-8" title="Sales & settlements" description="Hammer value of lots closed versus payouts settled, by month">
          <AreaTrendChart
            data={monthly.map((m) => ({ label: m.label, hammer: m.hammer, settled: m.settled }))}
            series={[
              { key: "hammer", name: "Hammer value", color: "#bd9142" },
              { key: "settled", name: "Payout settled", color: "#172744" },
            ]}
            height={264}
            valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
          />
        </Panel>

        <Panel className="xl:col-span-4" title="Order fulfilment" description="Won lots by current status">
          {myOrders.length === 0 ? (
            <EmptyState compact icon={<Boxes />} title="No orders yet" />
          ) : (
            <DonutChart
              height={230}
              centerValue={String(myOrders.length)}
              centerLabel="orders"
              data={[
                { name: "Pending payment", value: counts.pending_payment ?? 0, color: "#bd9142" },
                { name: "Paid", value: counts.paid ?? 0, color: "#172744" },
                { name: "Processing", value: counts.processing ?? 0, color: "#4a5f7e" },
                { name: "Shipped", value: counts.shipped ?? 0, color: "#1f5f99" },
                { name: "Delivered", value: counts.delivered ?? 0, color: "#1e7a4e" },
                { name: "Cancelled", value: counts.cancelled ?? 0, color: "#b3261e" },
              ].filter((d) => d.value > 0)}
            />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Live auctions */}
        <Panel className="xl:col-span-7" padded={false} title="Live right now" description="Lots currently open for bidding" action={<Button asChild variant="ghost" size="sm"><Link href="/seller/auctions">All auctions <ArrowRight /></Link></Button>}>
          {live.length === 0 ? (
            <div className="p-5"><EmptyState compact icon={<Gavel />} title="Nothing live" description="Publish a scheduled auction or request a new sale." /></div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Lot</th>
                    <th className="px-3 py-3 text-right">Current bid</th>
                    <th className="px-3 py-3 text-right">Bids</th>
                    <th className="px-5 py-3 text-right">Closes</th>
                  </tr>
                </thead>
                <tbody>
                  {live.slice(0, 5).map((a) => (
                    <tr key={a.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3">
                        <Link href={`/auction/${a.id}`} className="flex items-center gap-3">
                          <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={a.images[0]} alt="" /></span>
                          <span className="min-w-0">
                            <span className="block max-w-[240px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{a.title}</span>
                            <span className="block text-[11.5px] text-ink-400">Lot {a.lotRef}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(a.currentBid || a.startingPrice, currency)}</td>
                      <td className="tnum px-3 py-3 text-right text-ink-600">{a.bidCount}</td>
                      <td className="px-5 py-3 text-right"><Countdown to={a.endAt} variant="compact" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* Requests & settlements */}
        <div className="space-y-6 xl:col-span-5">
          <Panel title="Settlement summary" description="Payouts after commission is deducted">
            <dl className="space-y-3 text-[13.5px]">
              <div className="flex items-center justify-between"><dt className="text-ink-500">Gross hammer sales</dt><dd className="tnum font-semibold text-ink-900">{formatMoney(grossSales, currency)}</dd></div>
              <div className="flex items-center justify-between"><dt className="text-ink-500">Platform commission ({commissionRate}%)</dt><dd className="tnum font-semibold text-[#a3241c]">− {formatMoney(commission, currency)}</dd></div>
              <div className="flex items-center justify-between border-t border-border/70 pt-3"><dt className="font-semibold text-ink-900">Net earnings</dt><dd className="tnum font-bold text-ink-950">{formatMoney(netEarnings, currency)}</dd></div>
              <div className="flex items-center justify-between"><dt className="text-ink-500">Paid out to date</dt><dd className="tnum font-semibold text-ink-900">{formatMoney(paidOut, currency)}</dd></div>
              <div className="flex items-center justify-between"><dt className="text-ink-500"><Hourglass className="mr-1 inline size-3.5" /> Pending settlement</dt><dd className="tnum font-semibold text-gold-800">{formatMoney(pendingSettlement, currency)}</dd></div>
            </dl>
            <Button asChild variant="outline" size="sm" className="mt-4 w-full"><Link href="/seller/earnings">View sales & earnings</Link></Button>
          </Panel>

          <Panel title="Auction requests" description="Submitted to the specialist desk" action={<Button asChild variant="ghost" size="sm"><Link href="/seller/requests">Manage</Link></Button>}>
            {myRequests.length === 0 ? (
              <EmptyState compact icon={<FileClock />} title="No requests yet" description="Request a specialist-reviewed sale." />
            ) : (
              <ul className="space-y-3">
                {myRequests.slice(0, 3).map((r) => (
                  <li key={r.id} className="flex items-center gap-3">
                    <span className="relative block h-10 w-12 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={r.image} alt="" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-ink-900">{r.title}</p>
                      <p className="text-[11.5px] text-ink-400">{r.ref} · {formatDateTimeShort(r.submittedAt)}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-6" padded={false} title="Top selling lots" description="Highest value orders on your account">
          {topLots.length === 0 ? (
            <div className="p-5"><EmptyState compact icon={<HandCoins />} title="No sales yet" /></div>
          ) : (
            <ul className="divide-y divide-border/70">
              {topLots.map((o) => (
                <li key={o.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={o.auctionImage} alt="" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink-900">{o.auctionTitle}</p>
                    <p className="text-[11.5px] text-ink-400">{o.buyerName} · {o.ref}</p>
                  </div>
                  <div className="text-right">
                    <p className="tnum text-[13.5px] font-bold text-ink-950">{formatMoney(o.amount, currency)}</p>
                    <StatusBadge status={o.status} className="mt-1" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="xl:col-span-6" title="Latest bid activity" description="Bids landing on your lots">
          {bidActivity.length === 0 ? (
            <EmptyState compact icon={<Gavel />} title="No bids yet" />
          ) : (
            <ul className="space-y-2.5">
              {bidActivity.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 text-[13px]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={cn("size-2 shrink-0 rounded-full", b.status === "leading" ? "bg-gold-500" : b.status === "won" ? "bg-[#1e7a4e]" : "bg-ink-300")} />
                    <span className="min-w-0 truncate text-ink-700">
                      <span className="font-semibold text-ink-900">{b.bidderName}</span> bid on <Link href={`/auction/${b.auctionId}`} className="font-medium hover:text-gold-800 hover:underline">{b.title}</Link>
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tnum text-[12.5px] font-semibold text-ink-900">{formatMoney(b.amount, currency)}</span>
                    <Badge variant={b.status === "leading" ? "gold" : b.status === "won" ? "success" : "muted"}>{b.status === "outbid" ? "overtaken" : b.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Catalogue by category" description="Your listings across departments" className="hidden xl:block">
        <BarsChart
          height={200}
          horizontal
          data={Object.entries(mine.reduce<Record<string, number>>((acc, a) => { acc[a.categoryId] = (acc[a.categoryId] ?? 0) + 1; return acc; }, {})).map(([k, v]) => ({ label: k.replace("cat-", "").replace(/^\w/, (c) => c.toUpperCase()), listings: v }))}
          series={[{ key: "listings", name: "Listings", color: "#bd9142" }]}
        />
      </Panel>
    </div>
  );
}
