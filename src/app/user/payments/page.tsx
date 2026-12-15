"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, CreditCard, Download, ReceiptText, Search, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency, useUserOrders, useUserTransactions } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { downloadCsv, MetricCard, Panel } from "@/components/dashboards/widgets";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatDate, formatDateTimeShort, formatMoney, cn } from "@/lib/utils";
import type { Transaction } from "@/types";

type Direction = "all" | "out" | "in";

export default function PaymentHistoryPage() {
  const actor = useCurrentActor();
  const userId = actor.kind === "bidder" ? actor.id : undefined;
  const currency = useCurrency();
  const transactions = useUserTransactions(userId);
  const orders = useUserOrders(userId);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<"all" | Transaction["status"]>("all");
  const [direction, setDirection] = React.useState<Direction>("all");
  const [page, setPage] = React.useState(1);
  const [view, setView] = React.useState<Transaction | null>(null);
  const PAGE_SIZE = 8;

  const isOutflow = (t: Transaction) => t.type === "Auction Purchase" || t.type === "Buyer Premium" || t.type === "Security Deposit";
  const isRefund = (t: Transaction) => t.type === "Refund";

  const filtered = transactions.filter((t) => {
    if (status !== "all" && t.status !== status) return false;
    if (direction === "out" && !isOutflow(t)) return false;
    if (direction === "in" && !isRefund(t)) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (!`${t.ref} ${t.auctionTitle ?? ""} ${t.method} ${t.type}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
  React.useEffect(() => { setPage(1); }, [query, status, direction]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const paidOut = transactions.filter((t) => isOutflow(t) && t.status === "completed").reduce((s, t) => s + Math.abs(t.amount), 0);
  const pending = transactions.filter((t) => t.status === "pending").reduce((s, t) => s + Math.abs(t.amount), 0);
  const refunded = transactions.filter((t) => isRefund(t) && t.status !== "failed").reduce((s, t) => s + Math.abs(t.amount), 0);
  const dueOrders = orders.filter((o) => o.status === "pending_payment");

  const exportCsv = () => {
    downloadCsv("darbar-payment-history.csv", [
      ["Reference", "Date", "Description", "Type", "Method", "Status", "Amount (INR)"],
      ...filtered.map((t) => [t.ref, t.date, t.auctionTitle ?? t.note ?? "", t.type, t.method, t.status, t.amount]),
    ]);
    toast.success("CSV exported", { description: `${filtered.length} transactions saved to your downloads.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Every payment, deposit and refund on your account. Tax invoices are available for settled orders."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total paid" value={formatMoney(paidOut, currency, { compact: true })} icon={ArrowUpRight} accent="ink" hint={`${transactions.filter((t) => isOutflow(t) && t.status === "completed").length} settled payments`} />
        <MetricCard label="Pending payments" value={formatMoney(pending, currency, { compact: true })} icon={Wallet} accent={pending > 0 ? "red" : "green"} hint={dueOrders.length > 0 ? `${dueOrders.length} order${dueOrders.length === 1 ? "" : "s"} due` : "nothing due"} href={dueOrders.length > 0 ? "/user/won" : undefined} />
        <MetricCard label="Refunds received" value={formatMoney(refunded, currency, { compact: true })} icon={ArrowDownLeft} accent="green" hint="credited to source" />
        <MetricCard label="Bidding deposit" value={formatMoney(100000, currency, { compact: true })} icon={CreditCard} accent="gold" hint="refundable, held with escrow" />
      </div>

      {dueOrders.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-gold-300 bg-gold-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ReceiptText className="mt-0.5 size-5 shrink-0 text-gold-700" />
            <div>
              <p className="text-[14px] font-semibold text-ink-900">{dueOrders.length} won lot{dueOrders.length === 1 ? "" : "s"} awaiting payment — {formatMoney(dueOrders.reduce((s, o) => s + o.amount, 0), currency)}</p>
              <p className="mt-0.5 text-[12.5px] text-ink-600">Complete checkout within 7 days of the auction closing.</p>
            </div>
          </div>
          <Button asChild variant="gold" size="sm"><Link href="/user/won">Go to checkout</Link></Button>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by reference, lot or method…" className="pl-9" aria-label="Search payments" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <div className="flex gap-1 rounded-md bg-paper-200 p-0.5">
          {([["all", "All"], ["out", "Payments"], ["in", "Refunds"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setDirection(k)} className={cn("rounded px-3 py-1.5 text-[12.5px] font-medium cursor-pointer", direction === k ? "bg-white text-ink-900 shadow-xs" : "text-ink-500 hover:text-ink-800")} aria-pressed={direction === k}>{l}</button>
          ))}
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
          <SelectTrigger className="sm:w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState compact icon={<CreditCard />} title="No transactions found" description="Try a different search term or filter." />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-3 py-3">Description</th>
                    <th className="px-3 py-3">Method</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((t) => (
                    <tr key={t.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                      <td className="px-5 py-3 font-mono text-[12px] font-semibold text-ink-700">{t.ref}</td>
                      <td className="px-3 py-3">
                        <p className="max-w-[260px] truncate text-[13px] font-medium text-ink-900">{t.auctionTitle ?? t.type}</p>
                        <p className="text-[11.5px] text-ink-400">{t.type}</p>
                      </td>
                      <td className="px-3 py-3 text-[12.5px] text-ink-600">{t.method}</td>
                      <td className="px-3 py-3 text-[12.5px] text-ink-600">{formatDateTimeShort(t.date)}</td>
                      <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                      <td className={cn("tnum px-3 py-3 text-right font-semibold", t.amount < 0 || isRefund(t) ? "text-[#17603c]" : "text-ink-950")}>
                        {t.amount < 0 ? "−" : isRefund(t) ? "+" : ""}{formatMoney(Math.abs(t.amount), currency)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setView(t)}>View</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 px-5 py-3 sm:flex-row">
              <p className="text-[12.5px] text-ink-500">Showing <span className="tnum font-semibold text-ink-800">{(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)}</span> of <span className="tnum font-semibold text-ink-800">{filtered.length}</span> transactions</p>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
                <span className="tnum px-2 text-[12.5px] text-ink-600">Page {safePage} of {pageCount}</span>
                <Button variant="outline" size="sm" disabled={safePage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))}>Next</Button>
              </div>
            </div>
          </>
        )}
      </Panel>

      <Dialog open={!!view} onOpenChange={(o) => { if (!o) setView(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transaction {view?.ref}</DialogTitle>
            <DialogDescription>Recorded {view ? formatDate(view.date, { withTime: true }) : ""}</DialogDescription>
          </DialogHeader>
          {view && (
            <>
              <DialogBody className="space-y-4">
                <div className="rounded-lg bg-ink-950 p-5 text-paper-50">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-gold-400">{view.type}</p>
                  <p className="tnum mt-1.5 font-display text-3xl font-semibold">{formatMoney(Math.abs(view.amount), currency)}</p>
                  <p className="mt-1 text-[12.5px] text-ink-300">{view.auctionTitle ?? view.note ?? "Account transaction"}</p>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                  <div><dt className="label-caps">Status</dt><dd className="mt-1"><StatusBadge status={view.status} /></dd></div>
                  <div><dt className="label-caps">Method</dt><dd className="mt-1 font-medium text-ink-900">{view.method}</dd></div>
                  <div><dt className="label-caps">Reference</dt><dd className="mt-1 font-mono text-[12px] font-semibold text-ink-900">{view.ref}</dd></div>
                  <div><dt className="label-caps">Date</dt><dd className="mt-1 font-medium text-ink-900">{formatDate(view.date)}</dd></div>
                  {view.note && <div className="col-span-2"><dt className="label-caps">Note</dt><dd className="mt-1 text-ink-700">{view.note}</dd></div>}
                </dl>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setView(null)}>Close</Button>
                <Button
                  onClick={() => {
                    downloadCsv(`${view.ref}-receipt.csv`, [["Darbar Auctions — Payment receipt"], ["Reference", view.ref], ["Type", view.type], ["Method", view.method], ["Status", view.status], ["Amount (INR)", Math.abs(view.amount)], ["Date", view.date], ["Note", view.note ?? view.auctionTitle ?? ""]]);
                    toast.success("Receipt downloaded");
                  }}
                >
                  <Download /> Download receipt
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
