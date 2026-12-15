"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Banknote, CheckCircle2, Clock3, CreditCard, Download, IndianRupee, MoreHorizontal, RefreshCcw, RotateCcw, Search, Send, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { FilterChips, MetricCard, Panel, Pager, downloadCsv, usePaged } from "@/components/dashboards/widgets";
import { AreaTrendChart } from "@/components/charts/chart-kit";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDate, formatDateTimeShort, formatMoney, cn } from "@/lib/utils";
import type { Transaction } from "@/types";

const TYPE_ICON: Record<string, React.ElementType> = {
  "Auction Purchase": CreditCard, "Seller Payout": Send, "Commission": IndianRupee, "Refund": RotateCcw, "Security Deposit": Wallet, "Buyer Premium": Banknote,
};

export default function AdminPaymentsPage() {
  const actor = useCurrentActor();
  const currency = useCurrency();
  const transactions = useAppStore((s) => s.transactions);
  const refundTransaction = useAppStore((s) => s.refundTransaction);
  const settlePayout = useAppStore((s) => s.settlePayout);
  const canRefund = hasPermission(actor, "payments.refund");
  const canPayout = hasPermission(actor, "payments.payout");

  const [status, setStatus] = React.useState<"all" | Transaction["status"]>("all");
  const [type, setType] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [refundTarget, setRefundTarget] = React.useState<Transaction | null>(null);
  const [payoutTarget, setPayoutTarget] = React.useState<Transaction | null>(null);

  const list = React.useMemo(() => [...transactions].sort((a, b) => +new Date(b.date) - +new Date(a.date)), [transactions]);
  const selected = list.find((t) => t.id === selectedId) ?? null;

  const filtered = React.useMemo(() => list.filter((t) => {
    if (status !== "all" && t.status !== status) return false;
    if (type !== "all" && t.type !== type) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (!`${t.ref} ${t.userName} ${t.auctionTitle ?? ""} ${t.method} ${t.note ?? ""}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [list, status, type, query]);
  const paged = usePaged(filtered, 10);

  const completed = list.filter((t) => t.status === "completed");
  const inflow = completed.filter((t) => t.amount > 0 && t.type !== "Seller Payout" && t.type !== "Commission").reduce((s, t) => s + t.amount, 0);
  const outflow = completed.filter((t) => t.amount < 0 || t.type === "Seller Payout" || t.type === "Commission").reduce((s, t) => s + Math.abs(t.amount), 0);
  const pending = list.filter((t) => t.status === "pending");
  const pendingPayouts = pending.filter((t) => t.type === "Seller Payout");

  const monthly = React.useMemo(() => {
    const now = new Date();
    return Array.from({ length: 9 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (8 - i), 1);
      const next = new Date(now.getFullYear(), now.getMonth() - (8 - i) + 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      const inRange = list.filter((t) => t.status === "completed" && +new Date(t.date) >= +d && +new Date(t.date) < +next);
      return {
        label,
        inflow: inRange.filter((t) => t.amount > 0 && t.type !== "Seller Payout" && t.type !== "Commission").reduce((s, t) => s + t.amount, 0),
        outflow: inRange.filter((t) => t.amount < 0 || t.type === "Seller Payout" || t.type === "Commission").reduce((s, t) => s + Math.abs(t.amount), 0),
      };
    });
  }, [list]);

  const exportCsv = () => {
    downloadCsv("darbar-transactions.csv", [
      ["Reference", "Date", "Payer / Payee", "Description", "Type", "Method", "Status", "Amount (INR)"],
      ...filtered.map((t) => [t.ref, t.date, t.userName, t.auctionTitle ?? t.note ?? "", t.type, t.method, t.status, t.amount]),
    ]);
    toast.success("Transactions exported", { description: `${filtered.length} rows saved.` });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commerce"
        title="Payments & transactions"
        description="Every rupee moving through the platform — buyer payments, seller payouts, commission and refunds."
        actions={<Button variant="outline" size="sm" onClick={exportCsv}><Download /> Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total inflow" value={formatMoney(inflow, currency, { compact: true })} icon={ArrowDownLeft} accent="green" hint="completed buyer payments" />
        <MetricCard label="Total outflow" value={formatMoney(outflow, currency, { compact: true })} icon={ArrowUpRight} accent="ink" hint="payouts & commission" />
        <MetricCard label="Pending" value={formatMoney(pending.reduce((s, t) => s + Math.abs(t.amount), 0), currency, { compact: true })} icon={Clock3} accent={pending.length ? "gold" : "green"} hint={`${pending.length} transaction${pending.length === 1 ? "" : "s"}`} />
        <MetricCard label="Payouts to release" value={String(pendingPayouts.length)} icon={Send} accent={pendingPayouts.length ? "red" : "green"} hint={pendingPayouts.length ? formatMoney(pendingPayouts.reduce((s, t) => s + Math.abs(t.amount), 0), currency, { compact: true }) : "all released"} />
      </div>

      <Panel title="Cash flow" description="Completed inflow (buyer payments) and outflow (payouts and commission) by month">
        <AreaTrendChart
          data={monthly}
          series={[
            { key: "inflow", name: "Inflow", color: "#1e7a4e" },
            { key: "outflow", name: "Outflow", color: "#bd9142" },
          ]}
          height={240}
          valueFormatter={(v) => formatMoney(v, currency, { compact: true })}
        />
      </Panel>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 xl:flex-row xl:items-center">
        <FilterChips value={status} onChange={setStatus} options={[
          { value: "all", label: "All", count: list.length },
          { value: "completed", label: "Completed", count: list.filter((t) => t.status === "completed").length },
          { value: "pending", label: "Pending", count: list.filter((t) => t.status === "pending").length },
          { value: "failed", label: "Failed", count: list.filter((t) => t.status === "failed").length },
          { value: "refunded", label: "Refunded", count: list.filter((t) => t.status === "refunded").length },
        ]} />
        <div className="relative flex-1 xl:max-w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ref, party, lot…" className="pl-9" aria-label="Search transactions" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="xl:w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {["Auction Purchase", "Buyer Premium", "Seller Payout", "Commission", "Refund", "Security Deposit"].map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState compact icon={<CreditCard />} title="No transactions match" description="Try another filter or search term." /></div>
        ) : (
          <>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[920px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-3 py-3">Party & description</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3">Method</th>
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.slice.map((t) => {
                    const Icon = TYPE_ICON[t.type] ?? CreditCard;
                    return (
                      <tr key={t.id} className={cn("border-b border-border/60 last:border-0 hover:bg-paper-50", selectedId === t.id && "bg-gold-50/60")}>
                        <td className="px-5 py-3">
                          <button onClick={() => setSelectedId(t.id)} className="font-mono text-[12px] font-semibold text-ink-700 hover:text-gold-800 cursor-pointer">{t.ref}</button>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-ink-600"><Icon className="size-3.5" /></span>
                            <div className="min-w-0">
                              <p className="max-w-[230px] truncate text-[13px] font-semibold text-ink-900">{t.auctionTitle ?? t.userName}</p>
                              <p className="max-w-[250px] truncate text-[11.5px] text-ink-400">{t.userName}{t.auctionTitle ? " · " : ""}{t.note ?? ""}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3"><Badge variant={t.type === "Seller Payout" ? "info" : t.type === "Commission" ? "muted" : t.type === "Refund" ? "warning" : "gold"}>{t.type}</Badge></td>
                        <td className="px-3 py-3 text-[12.5px] text-ink-600">{t.method}</td>
                        <td className="px-3 py-3 text-[12px] text-ink-500">{formatDate(t.date)}</td>
                        <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                        <td className={cn("tnum px-3 py-3 text-right font-semibold", t.amount < 0 || t.type === "Commission" || t.type === "Seller Payout" ? "text-[#a3241c]" : "text-ink-950")}>
                          {t.amount < 0 || t.type === "Commission" || t.type === "Seller Payout" ? "− " : "+ "}{formatMoney(Math.abs(t.amount), currency)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label={`Actions for ${t.ref}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem onClick={() => setSelectedId(t.id)}><Search /> View details</DropdownMenuItem>
                              {t.type === "Seller Payout" && t.status === "pending" && (
                                <DropdownMenuItem disabled={!canPayout} onClick={() => setPayoutTarget(t)}><Send /> Release payout</DropdownMenuItem>
                              )}
                              {t.type === "Auction Purchase" && t.status === "completed" && (
                                <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" disabled={!canRefund} onClick={() => setRefundTarget(t)}><RotateCcw /> Issue refund</DropdownMenuItem></>
                              )}
                              {t.auctionId && <DropdownMenuItem asChild><Link href={`/auction/${t.auctionId}`}><IndianRupee /> View lot</Link></DropdownMenuItem>}
                              <DropdownMenuItem
                                onClick={() => {
                                  downloadCsv(`${t.ref}-record.csv`, [["Darbar Auctions — Transaction record"], ["Reference", t.ref], ["Party", t.userName], ["Type", t.type], ["Method", t.method], ["Status", t.status], ["Amount (INR)", t.amount], ["Date", t.date], ["Note", t.note ?? ""]]);
                                  toast.success("Transaction record downloaded");
                                }}
                              >
                                <Download /> Download record
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} unit="transactions" />
          </>
        )}
      </Panel>

      {/* Detail drawer-style dialog */}
      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelectedId(null); }}>
        <DialogContent className="max-w-lg">
          {selected && (() => {
            const Icon = TYPE_ICON[selected.type] ?? CreditCard;
            const out = selected.amount < 0 || selected.type === "Commission" || selected.type === "Seller Payout";
            return (
              <>
                <DialogHeader>
                  <DialogTitle>Transaction {selected.ref}</DialogTitle>
                  <DialogDescription>{selected.type} · {formatDateTimeShort(selected.date)}</DialogDescription>
                </DialogHeader>
                <DialogBody className="space-y-5">
                  <div className="rounded-xl bg-ink-950 p-5 text-paper-50">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-gold-400"><Icon className="size-3.5" /> {selected.type}</span>
                      <StatusBadge status={selected.status} />
                    </div>
                    <p className="tnum mt-3 font-display text-[34px] font-semibold leading-none">{out ? "− " : "+ "}{formatMoney(Math.abs(selected.amount), currency)}</p>
                    <p className="mt-2 text-[12.5px] text-ink-300">{selected.auctionTitle ?? selected.note ?? selected.userName}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                    <div><dt className="label-caps">Party</dt><dd className="mt-1 font-medium text-ink-900">{selected.userName}</dd></div>
                    <div><dt className="label-caps">Method</dt><dd className="mt-1 font-medium text-ink-900">{selected.method}</dd></div>
                    <div><dt className="label-caps">Reference</dt><dd className="mt-1 font-mono text-[12px] font-semibold text-ink-900">{selected.ref}</dd></div>
                    <div><dt className="label-caps">Date</dt><dd className="mt-1 font-medium text-ink-900">{formatDate(selected.date, { withTime: true })}</dd></div>
                    <div className="col-span-2"><dt className="label-caps">Note</dt><dd className="mt-1 leading-relaxed text-ink-700">{selected.note ?? "—"}</dd></div>
                  </dl>
                  {selected.type === "Seller Payout" && selected.status === "pending" && (
                    <div className="rounded-lg border border-[#bfdfca] bg-[#eef8f1] px-3.5 py-3 text-[12.5px] text-[#17603c]">
                      This payout is queued for the next Wednesday settlement run. Releasing it marks the NEFT transfer as completed.
                    </div>
                  )}
                </DialogBody>
                <DialogFooter>
                  {selected.type === "Seller Payout" && selected.status === "pending" && (
                    <Button variant="gold" disabled={!canPayout} onClick={() => { setPayoutTarget(selected); setSelectedId(null); }}><Send /> Release payout</Button>
                  )}
                  {selected.type === "Auction Purchase" && selected.status === "completed" && (
                    <Button variant="destructive" disabled={!canRefund} onClick={() => { setRefundTarget(selected); setSelectedId(null); }}><RotateCcw /> Issue refund</Button>
                  )}
                  <Button variant="outline" onClick={() => setSelectedId(null)}>Close</Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Refund confirm */}
      <Dialog open={!!refundTarget} onOpenChange={(o) => { if (!o) setRefundTarget(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Issue a refund?</DialogTitle>
            <DialogDescription>{refundTarget ? `${formatMoney(refundTarget.amount, currency)} will be returned to ${refundTarget.userName} via ${refundTarget.method}. The original transaction is marked refunded.` : ""}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="text-[12.5px] leading-relaxed text-ink-600">Refunds typically reflect in the buyer&apos;s account within 5–7 working days. A credit note is generated and the audit log records this action.</p>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (refundTarget) { const r = refundTransaction(refundTarget.id); if (r.ok) toast.success(r.message); else toast.error(r.message); setRefundTarget(null); } }}>Refund {refundTarget ? formatMoney(refundTarget.amount, currency) : ""}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payout confirm */}
      <Dialog open={!!payoutTarget} onOpenChange={(o) => { if (!o) setPayoutTarget(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Release seller payout?</DialogTitle>
            <DialogDescription>{payoutTarget ? `${formatMoney(Math.abs(payoutTarget.amount), currency)} will be transferred by NEFT to ${payoutTarget.userName}.` : ""}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex items-start gap-2.5 rounded-lg border border-[#bfdfca] bg-[#eef8f1] px-3.5 py-3 text-[12.5px] text-[#17603c]">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>Commission has already been deducted. The seller will be notified and the settlement ledger updated.</span>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayoutTarget(null)}>Cancel</Button>
            <Button variant="gold" onClick={() => { if (payoutTarget) { const r = settlePayout(payoutTarget.id); if (r.ok) toast.success(r.message); else toast.error(r.message); setPayoutTarget(null); } }}>Release payout</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
