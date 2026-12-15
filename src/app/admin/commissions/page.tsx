"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Download, IndianRupee, Percent, Search, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel, Pager, downloadCsv, usePaged } from "@/components/dashboards/widgets";
import { BarsChart } from "@/components/charts/chart-kit";
import { Avatar } from "@/components/shared/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, formatMoney, cn } from "@/lib/utils";

export default function AdminCommissionsPage() {
  const currency = useCurrency();
  const sellers = useAppStore((s) => s.sellers);
  const auctions = useAppStore((s) => s.auctions);
  const transactions = useAppStore((s) => s.transactions);
  const orders = useAppStore((s) => s.orders);

  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<"gross" | "commission" | "rate">("gross");
  const [page, setPage] = React.useState(1);

  const rows = React.useMemo(() => {
    return sellers.map((s) => {
      const sold = auctions.filter((a) => a.sellerId === s.id && a.status === "ended" && a.outcome === "sold");
      const gross = sold.reduce((n, a) => n + (a.winningBid ?? 0), 0);
      const commission = Math.round(gross * s.commissionRate / 100);
      const collected = transactions.filter((t) => t.userId === s.id && t.type === "Commission" && t.status === "completed").reduce((n, t) => n + Math.abs(t.amount), 0);
      const payoutPending = transactions.filter((t) => t.userId === s.id && t.type === "Seller Payout" && t.status === "pending").reduce((n, t) => n + Math.abs(t.amount), 0);
      return { seller: s, sold: sold.length, gross, commission, collected, payoutPending };
    });
  }, [sellers, auctions, transactions]);

  const filtered = React.useMemo(() => {
    let list = rows.filter((r) => !query.trim() || `${r.seller.name} ${r.seller.ownerName} ${r.seller.city}`.toLowerCase().includes(query.trim().toLowerCase()));
    list = [...list];
    if (sort === "gross") list.sort((a, b) => b.gross - a.gross);
    if (sort === "commission") list.sort((a, b) => b.commission - a.commission);
    if (sort === "rate") list.sort((a, b) => b.seller.commissionRate - a.seller.commissionRate);
    return list;
  }, [rows, query, sort]);
  const PAGE = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE));
  const paged = usePaged(filtered, PAGE);

  const totalGross = rows.reduce((s, r) => s + r.gross, 0);
  const totalCommission = rows.reduce((s, r) => s + r.commission, 0);
  const collected = rows.reduce((s, r) => s + r.collected, 0);
  const avgRate = rows.length ? rows.reduce((s, r) => s + r.seller.commissionRate, 0) / rows.length : 0;

  const topChart = [...rows].sort((a, b) => b.commission - a.commission).slice(0, 8).map((r) => ({ label: r.seller.name.length > 16 ? `${r.seller.name.slice(0, 15)}…` : r.seller.name, value: r.commission }));

  const commissionTx = transactions.filter((t) => t.type === "Commission").sort((a, b) => +new Date(b.date) - +new Date(a.date)).slice(0, 8);

  const exportCsv = () => {
    downloadCsv("darbar-commission-report.csv", [
      ["Seller", "Owner", "City", "Commission rate %", "Lots sold", "Gross sales (INR)", "Commission due (INR)", "Commission collected (INR)", "Payout pending (INR)"],
      ...filtered.map((r) => [r.seller.name, r.seller.ownerName, r.seller.city, r.seller.commissionRate, r.sold, r.gross, r.commission, r.collected, r.payoutPending]),
      ["TOTAL", "", "", avgRate.toFixed(1), "", totalGross, totalCommission, collected, ""],
    ]);
    toast.success("Commission report exported", { description: `${filtered.length} sellers included.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Commission management"
        description="Platform commission earned across sellers, with rates and collection status."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export report</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Commission due" value={formatMoney(totalCommission, currency, { compact: true })} icon={Percent} accent="gold" hint="on all sold lots" />
        <MetricCard label="Commission collected" value={formatMoney(collected, currency, { compact: true })} icon={IndianRupee} accent="green" hint="settled commission invoices" />
        <MetricCard label="Gross consignment sales" value={formatMoney(totalGross, currency, { compact: true })} icon={TrendingUp} accent="ink" hint="hammer value, sold lots" />
        <MetricCard label="Average seller rate" value={`${avgRate.toFixed(1)}%`} icon={Building2} accent="ink" hint={`${sellers.length} sellers on book`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Top commission contributors" description="Commission earned per seller (all-time)">
          <BarsChart horizontal height={300} data={topChart} series={[{ key: "value", name: "Commission", color: "#bd9142" }]} valueFormatter={(v) => formatMoney(v, currency, { compact: true })} />
        </Panel>
        <Panel className="xl:col-span-5" padded={false} title="Recent commission entries" description="Charged on settled sales">
          {commissionTx.length === 0 ? (
            <div className="p-5"><EmptyState compact icon={<Percent />} title="No commission entries yet" /></div>
          ) : (
            <ul className="divide-y divide-border/70">
              {commissionTx.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-gold-700"><Percent className="size-3.5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-semibold text-ink-900">{t.auctionTitle ?? t.note ?? t.type}</p>
                    <p className="text-[11px] text-ink-400">{t.userName} · {t.ref}</p>
                  </div>
                  <div className="text-right">
                    <p className="tnum text-[12.5px] font-bold text-ink-950">{formatMoney(Math.abs(t.amount), currency)}</p>
                    <Badge variant={t.status === "completed" ? "success" : "warning"}>{t.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search sellers…" className="pl-9" aria-label="Search sellers" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="sm:w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="gross">Sort: Gross sales</SelectItem>
            <SelectItem value="commission">Sort: Commission earned</SelectItem>
            <SelectItem value="rate">Sort: Commission rate</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Building2 />} title="No sellers found" description="Try another search." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Seller</th>
                    <th className="px-3 py-3 text-right">Rate</th>
                    <th className="px-3 py-3 text-right">Lots sold</th>
                    <th className="px-3 py-3 text-right">Gross sales</th>
                    <th className="px-3 py-3 text-right">Commission due</th>
                    <th className="px-3 py-3 text-right">Collected</th>
                    <th className="px-5 py-3 text-right">Payout pending</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((r) => (
                    <tr key={r.seller.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3">
                        <Link href="/admin/sellers" className="flex items-center gap-3">
                          <Avatar name={r.seller.name} hue={r.seller.hue} size="sm" />
                          <span className="min-w-0">
                            <span className="block max-w-[200px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{r.seller.name}</span>
                            <span className="block text-[11.5px] text-ink-400">{r.seller.city}, {r.seller.state}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="tnum px-3 py-3 text-right"><Badge variant={r.seller.commissionRate <= 6 ? "success" : r.seller.commissionRate >= 10 ? "warning" : "outline"}>{r.seller.commissionRate}%</Badge></td>
                      <td className="tnum px-3 py-3 text-right text-ink-700">{r.sold}</td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(r.gross, currency, { compact: true })}</td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-gold-800">{formatMoney(r.commission, currency, { compact: true })}</td>
                      <td className="tnum px-3 py-3 text-right text-[#17603c]">{formatMoney(r.collected, currency, { compact: true })}</td>
                      <td className={cn("tnum px-5 py-3 text-right", r.payoutPending > 0 ? "font-semibold text-[#a3241c]" : "text-ink-400")}>{r.payoutPending > 0 ? formatMoney(r.payoutPending, currency, { compact: true }) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-paper-50 text-[12.5px] font-semibold text-ink-900">
                    <td className="px-5 py-3">Total</td>
                    <td className="tnum px-3 py-3 text-right text-ink-500">{avgRate.toFixed(1)}% avg</td>
                    <td className="tnum px-3 py-3 text-right">{rows.reduce((s, r) => s + r.sold, 0)}</td>
                    <td className="tnum px-3 py-3 text-right">{formatMoney(totalGross, currency, { compact: true })}</td>
                    <td className="tnum px-3 py-3 text-right text-gold-800">{formatMoney(totalCommission, currency, { compact: true })}</td>
                    <td className="tnum px-3 py-3 text-right text-[#17603c]">{formatMoney(collected, currency, { compact: true })}</td>
                    <td className="tnum px-5 py-3 text-right">{formatMoney(rows.reduce((s, r) => s + r.payoutPending, 0), currency, { compact: true })}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={PAGE} onPage={(p) => { paged.setPage(p); setPage(p); }} unit="sellers" />
          </>
        )}
      </Panel>
      <p className="text-center text-[11.5px] text-ink-400">Commission rates can be edited per seller under <Link href="/admin/sellers" className="font-semibold text-gold-800 hover:underline">Seller Management <ArrowRight className="inline size-3" /></Link></p>
    </div>
  );
}
