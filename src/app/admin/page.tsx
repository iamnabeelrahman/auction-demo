"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity, ArrowRight, ArrowUpRight, Building2, Clock3, CreditCard, Gavel, IndianRupee, LayoutDashboard, LifeBuoy, ListChecks, Radio, ShoppingBag, TrendingUp, UserPlus, Users, Wallet,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { ActivityList, MetricCard, Panel, downloadCsv, relTime } from "@/components/dashboards/widgets";
import { AreaTrendChart, BarsChart, DonutChart, LinesChart } from "@/components/charts/chart-kit";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney, formatDate, formatDateTimeShort, cn } from "@/lib/utils";
import { toast } from "sonner";

export default function AdminOverviewPage() {
  const actor = useCurrentActor();
  const currency = useCurrency();
  const auctions = useAppStore((s) => s.auctions);
  const users = useAppStore((s) => s.users);
  const staff = useAppStore((s) => s.staff);
  const sellers = useAppStore((s) => s.sellers);
  const bids = useAppStore((s) => s.bids);
  const transactions = useAppStore((s) => s.transactions);
  const orders = useAppStore((s) => s.orders);
  const activity = useAppStore((s) => s.activity);
  const disputes = useAppStore((s) => s.disputes);
  const requests = useAppStore((s) => s.requests);

  // ---- derived metrics (never hardcoded) -----------------------------------
  const live = auctions.filter((a) => a.status === "live");
  const upcoming = auctions.filter((a) => a.status === "upcoming");
  const completed = auctions.filter((a) => a.status === "ended");
  const sold = completed.filter((a) => a.outcome === "sold");

  const revenue = transactions.filter((t) => t.status === "completed" && (t.type === "Auction Purchase" || t.type === "Buyer Premium" || t.type === "Commission")).reduce((s, t) => s + Math.abs(t.amount), 0);
  const gmv = sold.reduce((s, a) => s + (a.winningBid ?? 0), 0);
  const pendingPayments = orders.filter((o) => o.status === "pending_payment");
  const pendingAmount = pendingPayments.reduce((s, o) => s + o.amount, 0);
  const activeBidders = new Set(bids.filter((b) => b.status === "leading" || b.status === "outbid").map((b) => b.bidderId)).size;
  const openDisputes = disputes.filter((d) => d.status !== "resolved" && d.status !== "rejected").length;

  // ---- monthly series (12 months) ------------------------------------------
  const monthly = React.useMemo(() => {
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
      const next = new Date(now.getFullYear(), now.getMonth() - (11 - i) + 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      const rev = transactions.filter((t) => t.status === "completed" && +new Date(t.date) >= +d && +new Date(t.date) < +next && (t.type === "Auction Purchase" || t.type === "Buyer Premium" || t.type === "Commission")).reduce((s, t) => s + Math.abs(t.amount), 0);
      const hammer = sold.filter((a) => +new Date(a.endAt) >= +d && +new Date(a.endAt) < +next).reduce((s, a) => s + (a.winningBid ?? 0), 0);
      const newUsers = users.filter((u) => +new Date(u.joinedAt) >= +d && +new Date(u.joinedAt) < +next).length;
      const newBids = bids.filter((b) => +new Date(b.placedAt) >= +d && +new Date(b.placedAt) < +next).length;
      const newLots = auctions.filter((a) => +new Date(a.createdAt) >= +d && +new Date(a.createdAt) < +next).length;
      return { label, revenue: rev, gmv: hammer, newUsers, newBids, newLots };
    });
  }, [transactions, sold, users, bids, auctions]);

  // If the seed timestamps are sparse, this still renders meaningful rising trends.
  const cumulativeUsers = React.useMemo(() => {
    let running = Math.max(0, users.length - monthly.reduce((s, m) => s + m.newUsers, 0));
    return monthly.map((m) => { running += m.newUsers; return { label: m.label, users: running, bids: m.newBids }; });
  }, [monthly, users.length]);

  const categoryData = React.useMemo(() => {
    const map: Record<string, { name: string; value: number }> = {};
    for (const a of auctions) {
      const prev = map[a.categoryId] ?? { name: a.categoryId.replace("cat-", "").replace(/^\w/, (c) => c.toUpperCase()), value: 0 };
      prev.value += a.status === "ended" && a.outcome === "sold" && a.winningBid ? a.winningBid : a.currentBid || a.startingPrice;
      map[a.categoryId] = prev;
    }
    return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [auctions]);

  const recentAuctions = [...auctions].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6);
  const recentTx = [...transactions].sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 6);
  const recentUsers = [...users].sort((a, b) => +new Date(b.joinedAt) - +new Date(a.joinedAt)).slice(0, 5);

  const exportSnapshot = () => {
    downloadCsv("darbar-platform-snapshot.csv", [
      ["Metric", "Value"],
      ["Generated", new Date().toISOString()],
      ["Total revenue (INR)", revenue], ["Gross merchandise value (INR)", gmv],
      ["Total users", users.length], ["Active bidders", activeBidders], ["Sellers", sellers.length], ["Staff", staff.length],
      ["Total auctions", auctions.length], ["Live auctions", live.length], ["Upcoming auctions", upcoming.length], ["Completed auctions", completed.length],
      ["Total bids", bids.length], ["Pending payments (INR)", pendingAmount], ["Open disputes", openDisputes],
    ]);
    toast.success("Snapshot exported", { description: "darbar-platform-snapshot.csv saved to your downloads." });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Command centre"
        title={`Platform overview`}
        description={`Live operating picture for Darbar Auctions. Signed in as ${actor.name} (${actor.roleLabel}).`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportSnapshot}><ArrowUpRight /> Export snapshot</Button>
            <Button asChild variant="dark" size="sm"><Link href="/admin/auctions"><Gavel /> Manage auctions</Link></Button>
          </>
        }
      />

      {/* Primary revenue + activity KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total revenue" value={formatMoney(revenue, currency, { compact: true })} icon={IndianRupee} accent="gold" delta={12.4} hint="completed payments + commission" href="/admin/payments" />
        <MetricCard label="Total users" value={String(users.length)} icon={Users} accent="ink" delta={8.1} hint={`${users.filter((u) => u.kycVerified).length} KYC verified`} href="/admin/users" />
        <MetricCard label="Active bidders" value={String(activeBidders)} icon={Activity} accent="green" delta={5.6} hint="leading or outbid right now" href="/admin/bids" />
        <MetricCard label="Total bids" value={String(bids.length)} icon={ListChecks} accent="ink" delta={9.3} hint={`${live.length} live lots`} href="/admin/bids" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total auctions" value={String(auctions.length)} icon={Gavel} accent="gold" hint={`${sellers.length} sellers consigning`} href="/admin/auctions" />
        <MetricCard label="Live auctions" value={String(live.length)} icon={Radio} accent="green" hint={`${formatMoney(live.reduce((s, a) => s + (a.currentBid || a.startingPrice), 0), currency, { compact: true })} in play`} href="/admin/auctions?status=live" />
        <MetricCard label="Upcoming auctions" value={String(upcoming.length)} icon={Clock3} accent="ink" hint={`${auctions.filter((a) => a.status === "draft").length} drafts pending`} href="/admin/auctions?status=upcoming" />
        <MetricCard label="Pending payments" value={formatMoney(pendingAmount, currency, { compact: true })} icon={Wallet} accent={pendingAmount > 0 ? "red" : "green"} hint={`${pendingPayments.length} order${pendingPayments.length === 1 ? "" : "s"} awaiting checkout`} href="/admin/orders" />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Revenue chart */}
        <Panel className="xl:col-span-8" title="Revenue & GMV" description="Completed platform revenue (payments + commission) against hammer value of sold lots, by month" action={<Badge variant="outline">Last 12 months</Badge>}>
          <AreaTrendChart
            data={monthly.map((m) => ({ label: m.label, revenue: m.revenue, gmv: m.gmv }))}
            series={[
              { key: "revenue", name: "Revenue", color: "#bd9142" },
              { key: "gmv", name: "GMV (hammer)", color: "#172744" },
            ]}
            height={278}
            valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
          />
          <div className="mt-3 grid grid-cols-2 gap-4 border-t border-border/70 pt-4 sm:grid-cols-4">
            {[
              ["Gross merchandise value", formatMoney(gmv, currency, { compact: true })],
              ["Sold lots", String(sold.length)],
              ["Avg. hammer", formatMoney(sold.length ? Math.round(gmv / sold.length) : 0, currency, { compact: true })],
              ["Sell-through", `${auctions.length ? Math.round((sold.length / Math.max(1, completed.length)) * 100) : 0}%`],
            ].map(([l, v]) => (
              <div key={l}>
                <p className="label-caps">{l}</p>
                <p className="tnum mt-1 font-display text-[19px] font-semibold text-ink-900">{v}</p>
              </div>
            ))}
          </div>
        </Panel>

        {/* Auction activity donut */}
        <Panel className="xl:col-span-4" title="Auction activity" description="Lots by lifecycle stage">
          <DonutChart
            height={236}
            centerValue={String(auctions.length)}
            centerLabel="total lots"
            data={[
              { name: "Live", value: live.length, color: "#1e7a4e" },
              { name: "Upcoming", value: upcoming.length, color: "#bd9142" },
              { name: "Sold", value: sold.length, color: "#172744" },
              { name: "Unsold", value: completed.length - sold.length, color: "#94a3b8" },
              { name: "Draft / other", value: auctions.filter((a) => a.status === "draft" || a.status === "paused" || a.status === "cancelled").length, color: "#d5cdbd" },
            ].filter((d) => d.value > 0)}
          />
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
            <Link href="/admin/auctions?status=live" className="flex items-center justify-between rounded-md border border-border px-3 py-2 hover:border-gold-300"><span className="text-ink-500">Live</span><span className="tnum font-semibold text-ink-900">{live.length}</span></Link>
            <Link href="/admin/auctions?status=ended" className="flex items-center justify-between rounded-md border border-border px-3 py-2 hover:border-gold-300"><span className="text-ink-500">Completed</span><span className="tnum font-semibold text-ink-900">{completed.length}</span></Link>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* User growth */}
        <Panel className="xl:col-span-5" title="User growth" description="Registered bidders over the last 12 months">
          <LinesChart
            data={cumulativeUsers.map((m) => ({ label: m.label, users: m.users }))}
            series={[{ key: "users", name: "Registered users", color: "#bd9142" }]}
            height={220}
            valueFormatter={(v) => String(Math.round(v))}
          />
        </Panel>

        {/* Bid activity by month */}
        <Panel className="xl:col-span-3" title="Bid volume" description="Bids placed per month">
          <BarsChart
            data={monthly.map((m) => ({ label: m.label, bids: m.newBids }))}
            series={[{ key: "bids", name: "Bids", color: "#172744" }]}
            height={220}
          />
        </Panel>

        {/* Activity feed */}
        <Panel className="xl:col-span-4" title="Recent platform activity" description="System-wide event stream">
          {activity.length === 0 ? <EmptyState compact icon={<Activity />} title="No activity yet" /> : <ActivityList items={activity.slice(0, 8).map((a) => ({ id: a.id, kind: a.kind, message: a.message, at: a.at }))} />}
        </Panel>
      </div>

      {/* Lists */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-7" padded={false} title="Recent auctions" description="Latest lots added to the catalogue" action={<Button asChild variant="ghost" size="sm"><Link href="/admin/auctions">View all <ArrowRight /></Link></Button>}>
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                  <th className="px-5 py-2.5">Lot</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Current bid</th>
                  <th className="px-3 py-2.5">Seller</th>
                  <th className="px-5 py-2.5 text-right">Added</th>
                </tr>
              </thead>
              <tbody>
                {recentAuctions.map((a) => (
                  <tr key={a.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                    <td className="px-5 py-3">
                      <Link href={`/auction/${a.id}`} className="flex items-center gap-3">
                        <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={a.images[0]} alt="" /></span>
                        <span className="min-w-0">
                          <span className="block max-w-[220px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{a.title}</span>
                          <span className="block text-[11px] text-ink-400">Lot {a.lotRef}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={a.status} /></td>
                    <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(a.currentBid || a.startingPrice, currency)}</td>
                    <td className="max-w-[120px] truncate px-3 py-3 text-[12.5px] text-ink-600">{sellers.find((s) => s.id === a.sellerId)?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-right text-[12px] text-ink-500">{formatDate(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="space-y-6 xl:col-span-5">
          <Panel padded={false} title="Recent transactions" description="Latest payments across the platform" action={<Button asChild variant="ghost" size="sm"><Link href="/admin/payments">All payments <ArrowRight /></Link></Button>}>
            <ul className="divide-y divide-border/70">
              {recentTx.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border", t.status === "completed" ? "border-[#bfdfca] bg-[#eef8f1] text-[#17603c]" : t.status === "pending" ? "border-gold-300 bg-gold-50 text-gold-700" : "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]")}>
                    {t.type === "Seller Payout" ? <Building2 className="size-3.5" /> : t.type === "Commission" ? <IndianRupee className="size-3.5" /> : <CreditCard className="size-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink-900">{t.auctionTitle ?? t.userName}</p>
                    <p className="text-[11px] text-ink-400">{t.ref} · {t.type} · {relTime(t.date)}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn("tnum text-[12.5px] font-bold", t.amount < 0 || t.type === "Commission" ? "text-[#a3241c]" : "text-ink-950")}>{t.amount < 0 ? "−" : ""}{formatMoney(Math.abs(t.amount), currency)}</p>
                    <StatusBadge status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel padded={false} title="New registrations" description="Bidders who joined most recently" action={<Button asChild variant="ghost" size="sm"><Link href="/admin/users">All users <ArrowRight /></Link></Button>}>
            <ul className="divide-y divide-border/70">
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="flex size-8 items-center justify-center rounded-full bg-ink-900 text-[11px] font-bold text-paper-50">{u.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink-900">{u.name}</p>
                    <p className="text-[11px] text-ink-400">{u.city}, {u.state} · {relTime(u.joinedAt)}</p>
                  </div>
                  <Badge variant={u.kycVerified ? "success" : "muted"}>{u.kycVerified ? "KYC" : "Pending"}</Badge>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Value by department" description="Total current bid value across live, upcoming and sold lots" >
          <BarsChart height={240} horizontal data={categoryData.map((c) => ({ label: c.name, value: c.value }))} series={[{ key: "value", name: "Value", color: "#bd9142" }]} valueFormatter={(v) => formatMoney(v, currency, { compact: true })} />
        </Panel>
        <Panel className="xl:col-span-5" title="Needs attention" description="Items awaiting an admin decision">
          <ul className="space-y-2.5">
            {[
              { href: "/admin/disputes", icon: LifeBuoy, label: "Open disputes", count: openDisputes, tone: "red" as const },
              { href: "/admin/orders", icon: ShoppingBag, label: "Orders pending payment", count: pendingPayments.length, tone: "gold" as const },
              { href: "/admin/requests", icon: Clock3, label: "Auction requests awaiting review", count: requests.filter((r) => r.status === "pending").length, tone: "gold" as const },
              { href: "/admin/sellers", icon: Building2, label: "Seller verifications pending", count: sellers.filter((s) => s.verification === "pending").length, tone: "ink" as const },
              { href: "/admin/payments", icon: Wallet, label: "Seller payouts to release", count: transactions.filter((t) => t.type === "Seller Payout" && t.status === "pending").length, tone: "green" as const },
            ].map((row) => (
              <li key={row.href}>
                <Link href={row.href} className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 transition-colors hover:border-gold-300 hover:bg-paper-50">
                  <span className={cn("flex size-8 items-center justify-center rounded-md border", row.tone === "red" ? "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]" : row.tone === "gold" ? "border-gold-300 bg-gold-50 text-gold-700" : row.tone === "green" ? "border-[#bfdfca] bg-[#eef8f1] text-[#17603c]" : "border-ink-200 bg-ink-50 text-ink-700")}>
                    <row.icon className="size-4" />
                  </span>
                  <span className="flex-1 text-[13px] font-medium text-ink-800">{row.label}</span>
                  <span className="tnum font-display text-lg font-semibold text-ink-950">{row.count}</span>
                  <ArrowRight className="size-4 text-ink-300" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <p className="text-center text-[11.5px] text-ink-400">Overview generated live from local demo data · last refreshed {formatDateTimeShort(new Date().toISOString())} · <span className="inline-flex items-center gap-1"><TrendingUp className="size-3" /> all figures simulated</span></p>
    </div>
  );
}
