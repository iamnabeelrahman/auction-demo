"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Banknote, Clock3, Download, HandCoins, IndianRupee, Landmark, Percent, Search, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { downloadCsv, MetricCard, Panel } from "@/components/dashboards/widgets";
import { BarsChart, DonutChart } from "@/components/charts/chart-kit";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, formatMoney, cn } from "@/lib/utils";

export default function SellerEarningsPage() {
  const actor = useCurrentActor();
  const seller = actor.seller;
  const sellerId = seller?.id;
  const currency = useCurrency();
  const auctions = useAppStore((s) => s.auctions);
  const orders = useAppStore((s) => s.orders);
  const transactions = useAppStore((s) => s.transactions);
  const [query, setQuery] = React.useState("");
  const [kind, setKind] = React.useState<"all" | "payouts" | "sales">("all");
  const [status, setStatus] = React.useState("all");

  const sold = React.useMemo(() => auctions.filter((a) => a.sellerId === sellerId && a.status === "ended" && a.outcome === "sold"), [auctions, sellerId]);
  const myOrders = React.useMemo(() => orders.filter((o) => o.sellerId === sellerId), [orders, sellerId]);
  const myTx = React.useMemo(() => transactions.filter((t) => t.userId === sellerId).sort((a, b) => +new Date(b.date) - +new Date(a.date)), [transactions, sellerId]);

  const rate = seller?.commissionRate ?? 8;
  const gross = sold.reduce((s, a) => s + (a.winningBid ?? 0), 0);
  const commission = Math.round(gross * rate / 100);
  const net = gross - commission;
  const paidOut = myTx.filter((t) => t.type === "Seller Payout" && t.status === "completed").reduce((s, t) => s + Math.abs(t.amount), 0);
  const pending = myTx.filter((t) => t.type === "Seller Payout" && t.status === "pending").reduce((s, t) => s + Math.abs(t.amount), 0);
  const commissionTx = myTx.filter((t) => t.type === "Commission" && t.status === "completed").reduce((s, t) => s + Math.abs(t.amount), 0);

  const ledger = React.useMemo(() => {
    const rows: { id: string; date: string; desc: string; lot?: string; type: string; status: string; amount: number; image?: string; auctionId?: string }[] = [];
    for (const o of myOrders) {
      rows.push({ id: `o-${o.id}`, date: o.createdAt, desc: o.auctionTitle, lot: o.ref, type: "Sale", status: o.status, amount: o.amount - o.buyerPremium, image: o.auctionImage, auctionId: o.auctionId });
    }
    for (const t of myTx) {
      rows.push({ id: `t-${t.id}`, date: t.date, desc: t.note ?? t.type, lot: t.ref, type: t.type === "Seller Payout" ? "Payout" : t.type, status: t.status, amount: t.amount });
    }
    let list = rows.sort((a, b) => +new Date(b.date) - +new Date(a.date));
    if (kind === "payouts") list = list.filter((r) => r.type === "Payout" || r.type === "Commission");
    if (kind === "sales") list = list.filter((r) => r.type === "Sale");
    if (status !== "all") list = list.filter((r) => r.status === status);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((r) => `${r.desc} ${r.lot ?? ""}`.toLowerCase().includes(q));
    }
    return list;
  }, [myOrders, myTx, kind, status, query]);

  const monthly = React.useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const next = new Date(now.getFullYear(), now.getMonth() - (5 - i) + 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      return {
        label,
        gross: sold.filter((a) => +new Date(a.endAt) >= +d && +new Date(a.endAt) < +next).reduce((s, a) => s + (a.winningBid ?? 0), 0),
        payout: myTx.filter((t) => t.type === "Seller Payout" && t.status === "completed" && +new Date(t.date) >= +d && +new Date(t.date) < +next).reduce((s, t) => s + Math.abs(t.amount), 0),
      };
    });
  }, [sold, myTx]);

  const byCategory = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of sold) map[a.categoryId] = (map[a.categoryId] ?? 0) + (a.winningBid ?? 0);
    return Object.entries(map).map(([k, v]) => ({ label: k.replace("cat-", "").replace(/^\w/, (c) => c.toUpperCase()), value: v }));
  }, [sold]);

  const exportCsv = () => {
    downloadCsv("darbar-sales-earnings.csv", [
      ["Date", "Type", "Description", "Reference", "Status", "Amount (INR)"],
      ...ledger.map((r) => [r.date, r.type, r.desc, r.lot ?? "", r.status, r.amount]),
    ]);
    toast.success("CSV exported", { description: `${ledger.length} ledger rows saved.` });
  };

  if (!seller) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales & earnings"
        title="Sales, commission and payouts"
        description={`Commission on your account is ${rate}%. Payouts are released after the buyer's payment clears and delivery is confirmed.`}
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export ledger</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Gross sales" value={formatMoney(gross, currency, { compact: true })} icon={IndianRupee} accent="gold" hint={`${sold.length} lots sold`} />
        <MetricCard label={`Commission (${rate}%)`} value={formatMoney(commission, currency, { compact: true })} icon={Percent} accent="red" hint="incl. GST" />
        <MetricCard label="Net earnings" value={formatMoney(net, currency, { compact: true })} icon={HandCoins} accent="green" hint="gross less commission" />
        <MetricCard label="Paid out" value={formatMoney(paidOut, currency, { compact: true })} icon={Banknote} accent="ink" hint="settled to bank" />
        <MetricCard label="Pending settlement" value={formatMoney(pending, currency, { compact: true })} icon={Clock3} accent={pending > 0 ? "gold" : "green"} hint={pending > 0 ? "in the next payout run" : "all settled"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-8" title="Gross sales vs payouts" description="Hammer value of lots sold, and cash settled to your bank, by month">
          <BarsChart
            height={264}
            data={monthly}
            series={[
              { key: "gross", name: "Gross sales", color: "#bd9142" },
              { key: "payout", name: "Payout settled", color: "#172744" },
            ]}
            valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
          />
        </Panel>
        <Panel className="xl:col-span-4" title="Sales by department" description="Hammer value, sold lots only">
          {byCategory.length === 0 ? <EmptyState compact icon={<IndianRupee />} title="No sales yet" description="Your first sale will appear here." /> : (
            <DonutChart
              height={250}
              centerValue={formatMoney(gross, currency, { compact: true })}
              centerLabel="gross"
              data={byCategory.map((c, i) => ({ name: c.label, value: c.value, color: ["#bd9142", "#172744", "#4a5f7e", "#dcbf7c", "#1e7a4e", "#6d82a0"][i % 6] }))}
              valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
            />
          )}
        </Panel>
      </div>

      <Panel
        padded={false}
        title="Settlement ledger"
        description="Every sale, commission deduction and payout on your account"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative hidden lg:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ledger…" className="h-8 w-48 pl-9 text-[12.5px]" aria-label="Search ledger" />
              {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2 -translate-y-1/2 text-ink-400 cursor-pointer" aria-label="Clear search"><X className="size-3.5" /></button>}
            </div>
            <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}>
              <SelectTrigger size="sm" className="w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All entries</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
                <SelectItem value="payouts">Payouts</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger size="sm" className="w-[130px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="pending_payment">Awaiting buyer</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      >
        {ledger.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<Wallet />} title="No ledger entries" description="Adjust the filters or search to see more." /></div>
        ) : (
          <div className="max-h-[520px] overflow-auto scroll-thin">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-3 py-3">Description</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {ledger.slice(0, 60).map((r) => (
                  <tr key={r.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                    <td className="px-5 py-3 text-[12.5px] text-ink-600">{formatDate(r.date)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        {r.image && <span className="relative block h-8 w-10 shrink-0 overflow-hidden rounded bg-ink-900"><SmartImage src={r.image} alt="" /></span>}
                        <div className="min-w-0">
                          <p className="max-w-[280px] truncate text-[13px] font-medium text-ink-900">{r.desc}</p>
                          {r.lot && <p className="font-mono text-[11px] text-ink-400">{r.lot}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Badge variant={r.type === "Payout" ? "info" : r.type === "Commission" ? "muted" : "gold"}>{r.type}</Badge>
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                    <td className={cn("tnum px-5 py-3 text-right font-semibold", r.amount < 0 || r.type === "Commission" ? "text-[#a3241c]" : "text-ink-950")}>
                      {r.amount < 0 || r.type === "Commission" ? "−" : "+"} {formatMoney(Math.abs(r.amount), currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Bank settlement details" description="Payouts are made by NEFT to your registered account">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <Landmark className="mt-0.5 size-5 shrink-0 text-gold-700" />
            <div>
              <p className="label-caps">Bank account</p>
              <p className="mt-1 text-[13.5px] font-semibold text-ink-900">{seller.bankAccount}</p>
              <p className="text-[12px] text-ink-500">{seller.name}</p>
            </div>
          </div>
          <div>
            <p className="label-caps">GSTIN</p>
            <p className="mt-1 font-mono text-[13px] font-semibold text-ink-900">{seller.gstin}</p>
            <p className="text-[12px] text-ink-500">PAN {seller.pan}</p>
          </div>
          <div>
            <p className="label-caps">Payout cycle</p>
            <p className="mt-1 text-[13.5px] font-semibold text-ink-900">Weekly — every Wednesday</p>
            <p className="text-[12px] text-ink-500">T+5 days after delivery confirmation</p>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-1.5 border-t border-border/70 pt-3 text-[12px] text-ink-500">
          <ArrowUpRight className="size-3.5 text-[#17603c]" /> Commission deducted on {commissionTx > 0 ? formatMoney(commissionTx, currency) : formatMoney(commission, currency)} of settled sales so far.
          <ArrowDownRight className="ml-2 size-3.5 text-ink-400" /> Pending payouts are released from the admin Payments module.
        </p>
      </Panel>
    </div>
  );
}
