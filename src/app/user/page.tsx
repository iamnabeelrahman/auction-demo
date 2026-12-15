"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, ArrowRight, Bell, CreditCard, Gavel, Heart, Sparkles, Trophy, Wallet } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useBidderSummary, useCurrency, useUserOrders, useUserTransactions, useUserWatchlist } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { formatMoney, cn } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel, ActivityList, relTime } from "@/components/dashboards/widgets";
import { AreaTrendChart } from "@/components/charts/chart-kit";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function UserOverviewPage() {
  const actor = useCurrentActor();
  const userId = actor.kind === "bidder" ? actor.id : undefined;
  const currency = useCurrency();
  const { rows, bids } = useBidderSummary(userId);
  const orders = useUserOrders(userId);
  const transactions = useUserTransactions(userId);
  const watchlist = useUserWatchlist(userId);
  const allNotifications = useAppStore((s) => s.notifications);
  const notifications = React.useMemo(() => allNotifications.filter((n) => n.userId === userId), [allNotifications, userId]);

  const activeRows = rows.filter((r) => r.status === "leading" || r.status === "outbid");
  const won = rows.filter((r) => r.status === "won");
  const totalBids = rows.reduce((n, r) => n + r.myBids.length, 0);
  const pendingOrders = orders.filter((o) => o.status === "pending_payment");
  const pendingTotal = pendingOrders.reduce((n, o) => n + o.amount, 0);

  const recentActivity = React.useMemo(() => {
    const fromBids = bids
      .slice()
      .sort((a, b) => +new Date(b.placedAt) - +new Date(a.placedAt))
      .slice(0, 6)
      .map((b) => ({
        id: `b-${b.id}`,
        kind: "bid",
        message: `${b.status === "leading" ? "You placed the leading bid" : b.status === "won" ? "You won the lot with a bid" : "You bid"} of ${formatMoney(b.amount, currency)}${rows.find((r) => r.auction.id === b.auctionId)?.auction.title ? ` on ${rows.find((r) => r.auction.id === b.auctionId)!.auction.title}` : ""}`,
        at: b.placedAt,
        href: `/auction/${b.auctionId}`,
      }));
    const fromTx = transactions.slice(0, 3).map((t) => ({
      id: `t-${t.id}`, kind: "payment", message: `${t.type} ${t.status === "completed" ? "completed" : t.status} — ${formatMoney(Math.abs(t.amount), currency)}${t.auctionTitle ? ` · ${t.auctionTitle}` : ""}`, at: t.date,
    }));
    return [...fromBids, ...fromTx].sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 8);
  }, [bids, transactions, rows, currency]);

  // Simple cumulative bidding chart over the last 6 months
  const chartData = React.useMemo(() => {
    const months: { label: string; value: number; count: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      const inMonth = bids.filter((b) => { const t = +new Date(b.placedAt); return t >= +d && t < +next; });
      months.push({ label, value: inMonth.reduce((s, b) => s + b.amount, 0), count: inMonth.length });
    }
    return months;
  }, [bids]);

  const firstName = actor.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description="Your bidding activity, active lots and settlements at a glance."
        actions={
          <>
            <Button asChild variant="outline" size="sm"><Link href="/user/watchlist"><Heart /> Watchlist</Link></Button>
            <Button asChild size="sm"><Link href="/auctions?status=live"><Gavel /> Browse live lots</Link></Button>
          </>
        }
      />

      {/* Pending payment banner */}
      {pendingOrders.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-gold-300 bg-gold-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CreditCard className="mt-0.5 size-5 shrink-0 text-gold-700" />
            <div>
              <p className="text-[14px] font-semibold text-ink-900">
                {pendingOrders.length} won lot{pendingOrders.length === 1 ? "" : "s"} awaiting payment — {formatMoney(pendingTotal, currency)}
              </p>
              <p className="mt-0.5 text-[12.5px] text-ink-600">Payment is due within 7 days of the auction closing. Complete checkout to arrange delivery.</p>
            </div>
          </div>
          <Button asChild variant="gold" size="sm" className="shrink-0"><Link href="/user/won">Complete checkout <ArrowRight /></Link></Button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total bids placed" value={String(totalBids)} icon={Gavel} accent="gold" hint={`across ${rows.length} lots`} href="/user/bids" />
        <MetricCard label="Active bids" value={String(activeRows.length)} icon={Activity} accent="ink" hint={`${activeRows.filter((r) => r.status === "leading").length} leading`} href="/user/active-bids" />
        <MetricCard label="Auctions won" value={String(won.length)} icon={Trophy} accent="green" hint="lifetime" href="/user/won" />
        <MetricCard label="Watchlist" value={String(watchlist.length)} icon={Heart} accent="ink" hint="saved lots" href="/user/watchlist" />
        <MetricCard label="Pending payments" value={formatMoney(pendingTotal, currency, { compact: true })} icon={Wallet} accent={pendingTotal > 0 ? "red" : "green"} hint={pendingTotal > 0 ? `${pendingOrders.length} order${pendingOrders.length === 1 ? "" : "s"}` : "all settled"} href="/user/payments" />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Chart */}
        <Panel
          className="xl:col-span-8"
          title="Bidding value — last 6 months"
          description="Total value of bids placed each month"
          action={<Badge variant="outline">Simulated</Badge>}
        >
          <AreaTrendChart
            data={chartData.map((m) => ({ label: m.label, value: m.value }))}
            series={[{ key: "value", name: "Bid value", color: "#bd9142" }]}
            height={260}
            valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
          />
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border/70 pt-4 text-center">
            <div>
              <p className="tnum font-display text-xl font-semibold text-ink-900">{chartData.reduce((s, m) => s + m.count, 0)}</p>
              <p className="mt-0.5 text-[11px] text-ink-400">Bids in period</p>
            </div>
            <div>
              <p className="tnum font-display text-xl font-semibold text-ink-900">{formatMoney(chartData.reduce((s, m) => s + m.value, 0), currency, { compact: true })}</p>
              <p className="mt-0.5 text-[11px] text-ink-400">Total bid value</p>
            </div>
            <div>
              <p className="tnum font-display text-xl font-semibold text-ink-900">{won.length > 0 ? `${Math.round((won.length / Math.max(1, rows.length)) * 100)}%` : "—"}</p>
              <p className="mt-0.5 text-[11px] text-ink-400">Win rate</p>
            </div>
          </div>
        </Panel>

        {/* Recent activity */}
        <Panel className="xl:col-span-4" title="Recent bidding activity" description="Your last bids and payments">
          {recentActivity.length === 0 ? (
            <EmptyState compact icon={<Gavel />} title="No activity yet" description="Place your first bid to see it here." />
          ) : (
            <ActivityList items={recentActivity} />
          )}
        </Panel>
      </div>

      {/* Active bids table + watchlist */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          padded={false}
          title="Active bids"
          description="Lots where you are currently leading or outbid"
          action={<Button asChild variant="ghost" size="sm"><Link href="/user/active-bids">View all <ArrowRight /></Link></Button>}
        >
          {activeRows.length === 0 ? (
            <div className="p-5"><EmptyState compact icon={<Gavel />} title="No active bids" description="Browse live auctions and place a bid." action={<Button asChild size="sm"><Link href="/auctions?status=live">Browse live lots</Link></Button>} /></div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-2.5">Lot</th>
                    <th className="px-3 py-2.5 text-right">My bid</th>
                    <th className="px-3 py-2.5 text-right">Current</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">Ends in</th>
                  </tr>
                </thead>
                <tbody>
                  {activeRows.slice(0, 5).map((r) => (
                    <tr key={r.auction.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3">
                        <Link href={`/auction/${r.auction.id}`} className="flex items-center gap-3">
                          <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900">
                            <SmartImage src={r.auction.images[0]} alt="" />
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-[240px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{r.auction.title}</span>
                            <span className="block text-[11.5px] text-ink-400">Lot {r.auction.lotRef}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(r.myHighest, currency)}</td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{formatMoney(r.auction.currentBid, currency)}</td>
                      <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                      <td className="px-5 py-3 text-right"><Countdown to={r.auction.endAt} variant="compact" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="Watchlist"
          description="Lots you are keeping an eye on"
          action={<Button asChild variant="ghost" size="sm"><Link href="/user/watchlist">Manage <ArrowRight /></Link></Button>}
        >
          {watchlist.length === 0 ? (
            <EmptyState compact icon={<Heart />} title="Your watchlist is empty" description="Tap the heart on any lot to save it here." />
          ) : (
            <ul className="divide-y divide-border/70">
              {watchlist.slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <Link href={`/auction/${a.id}`} className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-md bg-ink-900">
                    <SmartImage src={a.images[0]} alt="" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/auction/${a.id}`} className="block truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{a.title}</Link>
                    <p className="mt-0.5 text-[11.5px] text-ink-500">
                      {a.status === "live" ? <Countdown to={a.endAt} variant="compact" prefix="Closes in" /> : a.status === "upcoming" ? <Countdown to={a.startAt} variant="compact" prefix="Opens in" /> : "Ended"}
                    </p>
                  </div>
                  <span className="tnum shrink-0 text-[13px] font-semibold text-ink-900">{formatMoney(a.currentBid || a.startingPrice, currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Notifications preview */}
      <Panel
        title="Latest notifications"
        description="Outbid alerts, closing reminders and settlement updates"
        action={<Button asChild variant="ghost" size="sm"><Link href="/user/notifications"><Bell /> View all</Link></Button>}
      >
        <ul className="grid gap-3 md:grid-cols-2">
          {notifications.slice(0, 4).map((n) => (
            <li key={n.id} className={cn("rounded-lg border px-4 py-3", n.read ? "border-border bg-white" : "border-gold-300 bg-gold-50/70")}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink-900">{n.title}</p>
                <span className="shrink-0 text-[11px] text-ink-400">{relTime(n.createdAt)}</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-600">{n.message}</p>
              {n.link && <Link href={n.link} className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-semibold text-gold-800 hover:underline">Open <ArrowRight className="size-3" /></Link>}
            </li>
          ))}
        </ul>
      </Panel>

      <p className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-ink-400">
        <Sparkles className="size-3.5" /> All figures are simulated from demo data stored locally in your browser.
      </p>
    </div>
  );
}
