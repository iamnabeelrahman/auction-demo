"use client";

import * as React from "react";
import { BarChart3, CalendarRange, Download, FileSpreadsheet, FileText, IndianRupee, ListChecks, Percent, Printer, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { PageHeader } from "@/components/shared/page-header";
import { MetricCard, Panel, downloadCsv } from "@/components/dashboards/widgets";
import { AreaTrendChart, BarsChart, DonutChart, LinesChart } from "@/components/charts/chart-kit";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { formatMoney, formatNumber } from "@/lib/utils";

type Range = "3m" | "6m" | "12m";

export default function AdminReportsPage() {
  const currency = useCurrency();
  const auctions = useAppStore((s) => s.auctions);
  const users = useAppStore((s) => s.users);
  const sellers = useAppStore((s) => s.sellers);
  const bids = useAppStore((s) => s.bids);
  const transactions = useAppStore((s) => s.transactions);
  const orders = useAppStore((s) => s.orders);
  const categories = useAppStore((s) => s.categories);
  const [range, setRange] = React.useState<Range>("12m");
  const months = range === "3m" ? 3 : range === "6m" ? 6 : 12;

  const sold = auctions.filter((a) => a.status === "ended" && a.outcome === "sold");
  const completed = auctions.filter((a) => a.status === "ended");
  const gmv = sold.reduce((s, a) => s + (a.winningBid ?? 0), 0);
  const revenue = transactions.filter((t) => t.status === "completed" && (t.type === "Commission" || t.type === "Buyer Premium")).reduce((s, t) => s + Math.abs(t.amount), 0);
  const sellThrough = completed.length ? Math.round((sold.length / completed.length) * 100) : 0;

  const monthly = React.useMemo(() => {
    const now = new Date();
    return Array.from({ length: months }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
      const next = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i) + 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      const inMonth = (iso: string) => +new Date(iso) >= +d && +new Date(iso) < +next;
      return {
        label,
        gmv: sold.filter((a) => inMonth(a.endAt)).reduce((s, a) => s + (a.winningBid ?? 0), 0),
        revenue: transactions.filter((t) => t.status === "completed" && (t.type === "Commission" || t.type === "Buyer Premium") && inMonth(t.date)).reduce((s, t) => s + Math.abs(t.amount), 0),
        bids: bids.filter((b) => inMonth(b.placedAt)).length,
        users: users.filter((u) => inMonth(u.joinedAt)).length,
        lots: auctions.filter((a) => inMonth(a.createdAt)).length,
        sold: sold.filter((a) => inMonth(a.endAt)).length,
      };
    });
  }, [months, sold, transactions, bids, users, auctions]);

  const categoryRows = React.useMemo(() => categories.map((c) => {
    const lots = auctions.filter((a) => a.categoryId === c.id);
    const cSold = lots.filter((a) => a.status === "ended" && a.outcome === "sold");
    const value = cSold.reduce((s, a) => s + (a.winningBid ?? 0), 0);
    const ended = lots.filter((a) => a.status === "ended");
    return { category: c.name, lots: lots.length, live: lots.filter((a) => a.status === "live").length, sold: cSold.length, value, avg: cSold.length ? Math.round(value / cSold.length) : 0, rate: ended.length ? Math.round((cSold.length / ended.length) * 100) : 0, bids: lots.reduce((s, a) => s + a.bidCount, 0) };
  }).sort((a, b) => b.value - a.value), [categories, auctions]);

  const topLots = [...sold].sort((a, b) => (b.winningBid ?? 0) - (a.winningBid ?? 0)).slice(0, 10);
  const sellerRows = sellers.map((s) => {
    const soldLots = sold.filter((a) => a.sellerId === s.id);
    const gross = soldLots.reduce((n, a) => n + (a.winningBid ?? 0), 0);
    return { seller: s, lots: auctions.filter((a) => a.sellerId === s.id).length, sold: soldLots.length, gross, commission: Math.round(gross * s.commissionRate / 100) };
  }).sort((a, b) => b.gross - a.gross);

  // ---- CSV exports ----------------------------------------------------------
  const stamp = new Date().toISOString().slice(0, 10);
  const exportGmv = () => {
    downloadCsv(`darbar-report-auction-performance-${stamp}.csv`, [
      ["Darbar Auctions — Auction performance report", `Generated ${stamp}`],
      [],
      ["Month", "GMV (INR)", "Platform revenue (INR)", "Lots created", "Lots sold", "Bids placed", "New users"],
      ...monthly.map((m) => [m.label, m.gmv, m.revenue, m.lots, m.sold, m.bids, m.users]),
      ["TOTAL", monthly.reduce((s, m) => s + m.gmv, 0), monthly.reduce((s, m) => s + m.revenue, 0), monthly.reduce((s, m) => s + m.lots, 0), monthly.reduce((s, m) => s + m.sold, 0), monthly.reduce((s, m) => s + m.bids, 0), monthly.reduce((s, m) => s + m.users, 0)],
    ]);
    toast.success("Auction performance CSV exported", { description: `darbar-report-auction-performance-${stamp}.csv` });
  };
  const exportCategories = () => {
    downloadCsv(`darbar-report-categories-${stamp}.csv`, [
      ["Category", "Total lots", "Live lots", "Lots sold", "Sell-through %", "Hammer value (INR)", "Average hammer (INR)", "Bids received"],
      ...categoryRows.map((r) => [r.category, r.lots, r.live, r.sold, r.rate, r.value, r.avg, r.bids]),
    ]);
    toast.success("Category report CSV exported");
  };
  const exportSellers = () => {
    downloadCsv(`darbar-report-sellers-${stamp}.csv`, [
      ["Seller", "Owner", "City", "Lots", "Sold", "Gross sales (INR)", "Commission rate %", "Commission (INR)"],
      ...sellerRows.map((r) => [r.seller.name, r.seller.ownerName, r.seller.city, r.lots, r.sold, r.gross, r.seller.commissionRate, r.commission]),
    ]);
    toast.success("Seller report CSV exported");
  };
  const exportBidders = () => {
    downloadCsv(`darbar-report-bidders-${stamp}.csv`, [
      ["User ID", "Name", "Email", "City", "State", "Status", "KYC", "Bids placed", "Total spent (INR)", "Joined"],
      ...users.map((u) => {
        const ub = bids.filter((b) => b.bidderId === u.id);
        const spent = orders.filter((o) => o.buyerId === u.id).reduce((s, o) => s + o.amount, 0);
        return [u.id, u.name, u.email, u.city, u.state, u.status, u.kycVerified ? "Verified" : "Pending", ub.length, spent, u.joinedAt];
      }),
    ]);
    toast.success("Bidder report CSV exported");
  };
  const exportTransactions = () => {
    downloadCsv(`darbar-report-transactions-${stamp}.csv`, [
      ["Reference", "Date", "Party", "Type", "Method", "Status", "Amount (INR)"],
      ...transactions.map((t) => [t.ref, t.date, t.userName, t.type, t.method, t.status, t.amount]),
    ]);
    toast.success("Transactions CSV exported");
  };
  const exportSummary = () => {
    downloadCsv(`darbar-report-executive-summary-${stamp}.csv`, [
      ["Darbar Auctions — Executive summary", `Generated ${stamp}`],
      ["Metric", "Value"],
      ["Gross merchandise value (INR)", gmv],
      ["Platform revenue — commission + premium (INR)", revenue],
      ["Lots sold", sold.length],
      ["Lots offered & closed", completed.length],
      ["Sell-through %", sellThrough],
      ["Average hammer (INR)", sold.length ? Math.round(gmv / sold.length) : 0],
      ["Total bids", bids.length],
      ["Registered users", users.length],
      ["Verified sellers", sellers.filter((s) => s.verification === "verified").length],
      ["Orders", orders.length],
    ]);
    toast.success("Executive summary CSV exported");
  };

  const reports = [
    { title: "Executive summary", desc: "Headline KPIs across the whole platform in a single sheet.", rows: 11, icon: FileText, onExport: exportSummary },
    { title: "Auction performance", desc: "Monthly GMV, revenue, lots, bids and registrations for the selected period.", rows: monthly.length + 2, icon: TrendingUp, onExport: exportGmv },
    { title: "Category report", desc: "Lots, sell-through, hammer value and bid volume by department.", rows: categoryRows.length, icon: BarChart3, onExport: exportCategories },
    { title: "Seller report", desc: "Gross sales and commission earned per gallery.", rows: sellerRows.length, icon: Percent, onExport: exportSellers },
    { title: "Bidder report", desc: "Registered bidders with bidding activity and lifetime spend.", rows: users.length, icon: Users, onExport: exportBidders },
    { title: "Transactions ledger", desc: "Every payment, payout, refund and commission entry.", rows: transactions.length, icon: IndianRupee, onExport: exportTransactions },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Reports & analytics"
        description="Performance of the marketplace with exportable, presentation-ready CSV reports."
        actions={
          <>
            <Select value={range} onValueChange={(v) => setRange(v as Range)}>
              <SelectTrigger className="w-[150px]" size="sm"><CalendarRange className="mr-1 size-3.5" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="3m">Last 3 months</SelectItem>
                <SelectItem value="6m">Last 6 months</SelectItem>
                <SelectItem value="12m">Last 12 months</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => { toast.info("Print view ready", { description: "Use your browser's print dialog to save a PDF of this dashboard." }); setTimeout(() => window.print(), 300); }}><Printer /> Print / PDF</Button>
            <Button variant="dark" size="sm" onClick={exportSummary}><Download /> Export summary</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="GMV" value={formatMoney(gmv, currency, { compact: true })} icon={IndianRupee} accent="gold" hint={`${sold.length} lots sold`} />
        <MetricCard label="Platform revenue" value={formatMoney(revenue, currency, { compact: true })} icon={TrendingUp} accent="green" hint="commission + buyer premium" />
        <MetricCard label="Sell-through" value={`${sellThrough}%`} icon={Percent} accent="ink" hint={`${sold.length} of ${completed.length} closed lots`} />
        <MetricCard label="Average hammer" value={formatMoney(sold.length ? Math.round(gmv / sold.length) : 0, currency, { compact: true })} icon={BarChart3} accent="ink" hint="per sold lot" />
        <MetricCard label="Bids placed" value={formatNumber(bids.length)} icon={ListChecks} accent="gold" hint={`${users.length} bidders registered`} />
      </div>

      <Tabs defaultValue="overview">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="overview">Performance</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="top-lots">Top lots</TabsTrigger>
            <TabsTrigger value="sellers">Sellers</TabsTrigger>
            <TabsTrigger value="exports">Exports</TabsTrigger>
          </TabsList>
          <p className="text-[12px] text-ink-400">Period: last {months} months · generated live from demo data</p>
        </div>

        <TabsContent value="overview" className="mt-4 space-y-6">
          <div className="grid gap-6 xl:grid-cols-12">
            <Panel className="xl:col-span-8" title="GMV & platform revenue" description="Hammer value of sold lots against commission and buyer premium earned">
              <AreaTrendChart
                data={monthly.map((m) => ({ label: m.label, gmv: m.gmv, revenue: m.revenue }))}
                series={[{ key: "gmv", name: "GMV", color: "#172744" }, { key: "revenue", name: "Revenue", color: "#bd9142" }]}
                height={270}
                valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
              />
            </Panel>
            <Panel className="xl:col-span-4" title="Revenue mix" description="Share of platform revenue">
              {(() => {
                const commission = transactions.filter((t) => t.type === "Commission" && t.status === "completed").reduce((s, t) => s + Math.abs(t.amount), 0);
                const premium = transactions.filter((t) => t.type === "Buyer Premium" && t.status === "completed").reduce((s, t) => s + Math.abs(t.amount), 0);
                return (
                  <DonutChart
                    height={250}
                    centerValue={formatMoney(revenue, currency, { compact: true })}
                    centerLabel="revenue"
                    data={[
                      { name: "Seller commission", value: commission, color: "#bd9142" },
                      { name: "Buyer's premium", value: premium, color: "#172744" },
                    ].filter((d) => d.value > 0)}
                    valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
                  />
                );
              })()}
            </Panel>
          </div>
          <div className="grid gap-6 xl:grid-cols-12">
            <Panel className="xl:col-span-6" title="Bidding activity" description="Bids placed and new bidder registrations each month">
              <LinesChart
                data={monthly.map((m) => ({ label: m.label, bids: m.bids, users: m.users }))}
                series={[{ key: "bids", name: "Bids", color: "#bd9142" }, { key: "users", name: "New users", color: "#1f5f99" }]}
                height={230}
                valueFormatter={(v) => String(Math.round(v))}
              />
            </Panel>
            <Panel className="xl:col-span-6" title="Supply" description="Lots catalogued and lots sold by month">
              <BarsChart
                data={monthly.map((m) => ({ label: m.label, lots: m.lots, sold: m.sold }))}
                series={[{ key: "lots", name: "Lots created", color: "#d5cdbd" }, { key: "sold", name: "Lots sold", color: "#bd9142" }]}
                height={230}
              />
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <Panel padded={false} title="Department performance" description="Sell-through and value by category" action={<Button variant="outline" size="sm" onClick={exportCategories}><Download /> Export</Button>}>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Category</th>
                    <th className="px-3 py-3 text-right">Lots</th>
                    <th className="px-3 py-3 text-right">Live</th>
                    <th className="px-3 py-3 text-right">Sold</th>
                    <th className="px-3 py-3 text-right">Sell-through</th>
                    <th className="px-3 py-3 text-right">Hammer value</th>
                    <th className="px-3 py-3 text-right">Avg. hammer</th>
                    <th className="px-5 py-3 text-right">Bids</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryRows.map((r) => (
                    <tr key={r.category} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3 font-semibold text-ink-900">{r.category}</td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{r.lots}</td>
                      <td className="tnum px-3 py-3 text-right text-[#a3241c]">{r.live}</td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{r.sold}</td>
                      <td className="px-3 py-3">
                        <div className="ml-auto flex w-28 items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-200"><div className="h-full rounded-full bg-gold-500" style={{ width: `${r.rate}%` }} /></div>
                          <span className="tnum w-9 text-right text-[12px] font-semibold text-ink-800">{r.rate}%</span>
                        </div>
                      </td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(r.value, currency, { compact: true })}</td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{formatMoney(r.avg, currency, { compact: true })}</td>
                      <td className="tnum px-5 py-3 text-right text-ink-700">{r.bids}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="top-lots" className="mt-4">
          <Panel padded={false} title="Top lots by hammer price" description="The ten highest-value results on record" action={<Button variant="outline" size="sm" onClick={exportGmv}><Download /> Export performance</Button>}>
            <ul className="divide-y divide-border/70">
              {topLots.map((a, i) => (
                <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="tnum w-6 shrink-0 font-display text-[18px] font-semibold text-ink-300">{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink-900">{a.title}</p>
                    <p className="text-[11.5px] text-ink-400">Lot {a.lotRef} · {a.bidCount} bids · {categories.find((c) => c.id === a.categoryId)?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="tnum text-[15px] font-bold text-ink-950">{formatMoney(a.winningBid ?? 0, currency)}</p>
                    <p className="text-[11px] text-ink-400">{a.startingPrice ? `${Math.round(((a.winningBid ?? 0) / a.startingPrice - 1) * 100)}% over start` : ""}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>

        <TabsContent value="sellers" className="mt-4">
          <Panel padded={false} title="Seller leaderboard" description="Ranked by gross hammer sales" action={<Button variant="outline" size="sm" onClick={exportSellers}><Download /> Export</Button>}>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">#</th>
                    <th className="px-3 py-3">Seller</th>
                    <th className="px-3 py-3 text-right">Lots</th>
                    <th className="px-3 py-3 text-right">Sold</th>
                    <th className="px-3 py-3 text-right">Gross sales</th>
                    <th className="px-5 py-3 text-right">Commission earned</th>
                  </tr>
                </thead>
                <tbody>
                  {sellerRows.map((r, i) => (
                    <tr key={r.seller.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="tnum px-5 py-3 font-semibold text-ink-400">{i + 1}</td>
                      <td className="px-3 py-3">
                        <p className="text-[13px] font-semibold text-ink-900">{r.seller.name}</p>
                        <p className="text-[11.5px] text-ink-400">{r.seller.city} · {r.seller.commissionRate}% commission</p>
                      </td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{r.lots}</td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{r.sold}</td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(r.gross, currency, { compact: true })}</td>
                      <td className="tnum px-5 py-3 text-right font-semibold text-gold-800">{formatMoney(r.commission, currency, { compact: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="exports" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {reports.map((r) => (
              <article key={r.title} className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <span className="flex size-10 items-center justify-center rounded-md border border-gold-200 bg-gold-50 text-gold-700"><r.icon className="size-5" /></span>
                  <span className="rounded-full bg-paper-200 px-2 py-0.5 text-[11px] font-semibold text-ink-500">{r.rows} rows</span>
                </div>
                <h3 className="mt-3 font-display text-[18px] font-semibold text-ink-900">{r.title}</h3>
                <p className="mt-1 flex-1 text-[12.5px] leading-relaxed text-ink-500">{r.desc}</p>
                <Button variant="outline" size="sm" className="mt-4 w-fit" onClick={r.onExport}><FileSpreadsheet /> Download CSV</Button>
              </article>
            ))}
          </div>
          <p className="mt-4 text-center text-[11.5px] text-ink-400">All exports are generated in your browser from the current local demo data and download instantly — no server involved.</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
