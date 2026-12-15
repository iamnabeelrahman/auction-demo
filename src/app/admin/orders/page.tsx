"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock3, Download, MapPin, Package, Search, ShoppingBag, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, usePaged } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDate, formatDateTimeShort, formatMoney, cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types";

const FLOW: OrderStatus[] = ["paid", "processing", "shipped", "delivered"];
const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  paid: "Start processing", processing: "Mark as shipped", shipped: "Mark as delivered",
};

export default function AdminOrdersPage() {
  const currency = useCurrency();
  const orders = useAppStore((s) => s.orders);
  const advance = useAppStore((s) => s.advanceOrderStatus);

  const [filter, setFilter] = React.useState<"all" | OrderStatus>("all");
  const [query, setQuery] = React.useState("");
  const [sellerFilter, setSellerFilter] = React.useState("all");
  const [viewId, setViewId] = React.useState<string | null>(null);

  const sellers = Array.from(new Set(orders.map((o) => o.sellerName)));
  const list = React.useMemo(() => [...orders].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [orders]);
  const filtered = list.filter((o) => (filter === "all" || o.status === filter) && (sellerFilter === "all" || o.sellerName === sellerFilter) && (!query.trim() || `${o.ref} ${o.auctionTitle} ${o.buyerName}`.toLowerCase().includes(query.trim().toLowerCase())));
  const paged = usePaged(filtered, 9);
  const view = list.find((o) => o.id === viewId) ?? null;

  const value = list.reduce((s, o) => s + o.amount, 0);
  const delivered = list.filter((o) => o.status === "delivered");
  const pendingPayment = list.filter((o) => o.status === "pending_payment");

  const exportCsv = () => {
    downloadCsv("darbar-orders.csv", [
      ["Order", "Date", "Lot", "Buyer", "Seller", "Status", "Total (INR)", "Buyer premium (INR)", "Tracking"],
      ...filtered.map((o) => [o.ref, o.createdAt, o.auctionTitle, o.buyerName, o.sellerName, o.status, o.amount, o.buyerPremium, o.trackingId ?? ""]),
    ]);
    toast.success("Orders exported", { description: `${filtered.length} rows saved.` });
  };

  const advanceOrder = (o: Order) => {
    const idx = FLOW.indexOf(o.status);
    const next = idx >= 0 ? FLOW[idx + 1] : undefined;
    if (!next) return;
    const res = advance(o.id, next);
    if (res.ok) toast.success(res.message, { description: next === "shipped" ? "A tracking number has been generated for the buyer." : undefined });
    else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Orders & fulfilment"
        description="Won lots move from payment to delivery. Progress orders through processing, dispatch and delivery."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total orders" value={String(list.length)} icon={ShoppingBag} accent="gold" hint="won lots" />
        <MetricCard label="Order value" value={formatMoney(value, currency, { compact: true })} icon={ShoppingBag} accent="ink" hint="incl. buyer premium" />
        <MetricCard label="Awaiting payment" value={String(pendingPayment.length)} icon={Clock3} accent={pendingPayment.length ? "red" : "green"} hint={formatMoney(pendingPayment.reduce((s, o) => s + o.amount, 0), currency, { compact: true })} />
        <MetricCard label="Delivered" value={String(delivered.length)} icon={CheckCircle2} accent="green" hint={`${Math.round((delivered.length / Math.max(1, list.length)) * 100)}% completion`} />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 xl:flex-row xl:items-center">
        <FilterChips value={filter} onChange={setFilter} options={[
          { value: "all", label: "All", count: list.length },
          { value: "pending_payment", label: "Pending", count: list.filter((o) => o.status === "pending_payment").length },
          { value: "paid", label: "Paid", count: list.filter((o) => o.status === "paid").length },
          { value: "processing", label: "Processing", count: list.filter((o) => o.status === "processing").length },
          { value: "shipped", label: "Shipped", count: list.filter((o) => o.status === "shipped").length },
          { value: "delivered", label: "Delivered", count: list.filter((o) => o.status === "delivered").length },
          { value: "cancelled", label: "Cancelled", count: list.filter((o) => o.status === "cancelled").length },
        ]} />
        <div className="relative flex-1 xl:max-w-[230px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search order, lot, buyer…" className="pl-9" aria-label="Search orders" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={sellerFilter} onValueChange={setSellerFilter}>
          <SelectTrigger className="xl:w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sellers</SelectItem>
            {sellers.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<ShoppingBag />} title="No orders match" description="Adjust your filters to see more." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[980px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Order</th>
                    <th className="px-3 py-3">Buyer</th>
                    <th className="px-3 py-3">Seller</th>
                    <th className="px-3 py-3 text-right">Total</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Placed</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((o) => (
                    <tr key={o.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3">
                        <button onClick={() => setViewId(o.id)} className="flex items-center gap-3 text-left cursor-pointer">
                          <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={o.auctionImage} alt="" /></span>
                          <span className="min-w-0">
                            <span className="block max-w-[210px] truncate text-[13px] font-semibold text-ink-900 hover:text-gold-800">{o.auctionTitle}</span>
                            <span className="block font-mono text-[11px] text-ink-400">{o.ref}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-3 py-3 text-[12.5px] text-ink-700">{o.buyerName}</td>
                      <td className="max-w-[130px] truncate px-3 py-3 text-[12.5px] text-ink-600">{o.sellerName}</td>
                      <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(o.amount, currency)}</td>
                      <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                      <td className="px-3 py-3 text-[12px] text-ink-500">{formatDate(o.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {NEXT_LABEL[o.status] && (
                            <Button size="sm" variant={o.status === "shipped" ? "gold" : "outline"} onClick={() => advanceOrder(o)}>
                              {o.status === "paid" && <Package className="size-3.5" />}
                              {o.status === "processing" && <Truck className="size-3.5" />}
                              {o.status === "shipped" && <CheckCircle2 className="size-3.5" />}
                              {NEXT_LABEL[o.status]}
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => setViewId(o.id)}>View</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="orders" />
          </>
        )}
      </Panel>

      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setViewId(null); }}>
        <DialogContent className="max-h-[92dvh] max-w-xl overflow-y-auto scroll-thin">
          {view && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">Order {view.ref} <StatusBadge status={view.status} /></DialogTitle>
                <DialogDescription>Placed {formatDateTimeShort(view.createdAt)} · {view.buyerName} → {view.sellerName}</DialogDescription>
              </DialogHeader>
              <DialogBody className="space-y-5">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-paper-50 p-3">
                  <span className="relative block h-16 w-20 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={view.auctionImage} alt="" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-ink-900">{view.auctionTitle}</p>
                    <Link href={`/auction/${view.auctionId}`} className="text-[12px] font-medium text-gold-800 hover:underline">View lot page →</Link>
                  </div>
                  <div className="text-right">
                    <p className="label-caps">Total paid</p>
                    <p className="tnum text-[17px] font-bold text-ink-950">{formatMoney(view.amount, currency)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                  <div className="rounded-md border border-border px-3 py-2"><p className="text-ink-400">Hammer price</p><p className="tnum mt-0.5 font-semibold text-ink-900">{formatMoney(view.amount - view.buyerPremium, currency)}</p></div>
                  <div className="rounded-md border border-border px-3 py-2"><p className="text-ink-400">Buyer&apos;s premium (12%)</p><p className="tnum mt-0.5 font-semibold text-ink-900">{formatMoney(view.buyerPremium, currency)}</p></div>
                </div>

                <div className="rounded-lg border border-border p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-500"><MapPin className="size-3.5" /> Delivery address</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink-800">{view.shippingAddress}</p>
                  {view.trackingId && <p className="mt-2 text-[12px] text-ink-500">Tracking: <span className="font-mono font-semibold text-ink-800">{view.trackingId}</span></p>}
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-500">Timeline</p>
                  <ol className="mt-3 space-y-0">
                    {view.timeline.map((t, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="relative mt-1.5 flex size-2.5 shrink-0 items-center justify-center">
                          <span className={cn("size-2 rounded-full", i === view.timeline.length - 1 ? "bg-gold-500" : "bg-ink-300")} />
                          {i < view.timeline.length - 1 && <span className="absolute top-3.5 left-1/2 h-[calc(100%+10px)] w-px -translate-x-1/2 bg-border" aria-hidden />}
                        </span>
                        <span className="flex-1 pb-3.5">
                          <span className="block text-[13px] font-medium text-ink-800">{t.label}</span>
                          <span className="block text-[11.5px] text-ink-400">{formatDateTimeShort(t.at)}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setViewId(null)}>Close</Button>
                {NEXT_LABEL[view.status] && <Button variant="gold" onClick={() => advanceOrder(view)}>{NEXT_LABEL[view.status]}</Button>}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
