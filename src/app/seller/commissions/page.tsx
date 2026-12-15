"use client";

import * as React from "react";
import Link from "next/link";
import { Calculator, Download, Info, Percent, ReceiptText, TrendingDown, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { downloadCsv, MetricCard, Panel } from "@/components/dashboards/widgets";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatMoney, formatNumber, cn } from "@/lib/utils";
import { BUYER_PREMIUM_PCT } from "@/lib/constants";

const TIERS = [
  { band: "Up to ₹5,00,000", rate: 10, note: "Standard consignment" },
  { band: "₹5,00,001 – ₹25,00,000", rate: 8, note: "Your current band" },
  { band: "₹25,00,001 – ₹1,00,00,000", rate: 6, note: "High-value lots" },
  { band: "Above ₹1,00,00,000", rate: 5, note: "By negotiation" },
];

export default function SellerCommissionsPage() {
  const actor = useCurrentActor();
  const seller = actor.seller;
  const currency = useCurrency();
  const auctions = useAppStore((s) => s.auctions);
  const transactions = useAppStore((s) => s.transactions);
  const [hammer, setHammer] = React.useState(250000);
  const [rateInput, setRateInput] = React.useState(seller?.commissionRate ?? 8);

  if (!seller) return null;

  const sold = auctions.filter((a) => a.sellerId === seller.id && a.status === "ended" && a.outcome === "sold");
  const rate = seller.commissionRate;
  const gross = sold.reduce((s, a) => s + (a.winningBid ?? 0), 0);
  const commission = Math.round(gross * rate / 100);
  const commissionTx = transactions.filter((t) => t.userId === seller.id && t.type === "Commission");

  const calcRate = Math.min(30, Math.max(0, rateInput || 0));
  const calcCommission = Math.round(hammer * calcRate / 100);
  const gst = Math.round(calcCommission * 0.18);
  const netPayout = hammer - calcCommission;

  const exportCsv = () => {
    downloadCsv("darbar-commission-statement.csv", [
      ["Commission statement — " + seller.name],
      ["Lot ref", "Lot", "Hammer (INR)", "Commission rate %", "Commission (INR)", "Net payout (INR)", "Closed"],
      ...sold.map((a) => {
        const h = a.winningBid ?? 0;
        const c = Math.round(h * rate / 100);
        return [a.lotRef, a.title, h, rate, c, h - c, a.endAt];
      }),
      ["", "TOTAL", gross, rate, commission, gross - commission, ""],
    ]);
    toast.success("Commission statement exported");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commissions"
        title="Commission & fee schedule"
        description="Transparent seller terms. Commission is charged only on lots that sell, and is deducted from your settlement."
        actions={<Button variant="outline" size="sm" onClick={exportCsv} disabled={sold.length === 0}><Download /> Commission statement</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Your commission rate" value={`${rate}%`} icon={Percent} accent="gold" hint="applied to hammer price" />
        <MetricCard label="Gross sales" value={formatMoney(gross, currency, { compact: true })} icon={Wallet} accent="ink" hint={`${sold.length} lots sold`} />
        <MetricCard label="Commission charged" value={formatMoney(commission, currency, { compact: true })} icon={TrendingDown} accent="red" hint="incl. GST" />
        <MetricCard label="Net received" value={formatMoney(gross - commission, currency, { compact: true })} icon={ReceiptText} accent="green" hint="after commission" />
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Fee schedule */}
        <div className="space-y-6 xl:col-span-7">
          <Panel title="Seller commission bands" description="Commission is tiered by hammer value. Higher-value lots attract lower rates.">
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-paper-100 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-4 py-2.5">Hammer price band</th>
                    <th className="px-4 py-2.5 text-right">Commission</th>
                    <th className="px-4 py-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {TIERS.map((t) => (
                    <tr key={t.band} className={cn("border-t border-border/70", t.rate === rate && "bg-gold-50/70")}>
                      <td className="px-4 py-3 font-medium text-ink-900">{t.band}</td>
                      <td className="tnum px-4 py-3 text-right font-semibold text-ink-900">{t.rate}%</td>
                      <td className="px-4 py-3 text-[12.5px] text-ink-500">{t.rate === rate ? <Badge variant="gold">{t.note}</Badge> : t.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-ink-500">
              <Info className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
              A buyer&apos;s premium of {BUYER_PREMIUM_PCT}% is charged to buyers separately and is not deducted from your settlement. Photography, cataloguing and standard insured shipping within India are included. There is no listing fee and no charge for unsold lots.
            </p>
          </Panel>

          <Panel padded={false} title="Commission deductions" description="Charged against each settled sale">
            {commissionTx.length === 0 ? (
              <p className="p-5 text-[13px] text-ink-500">No commission has been charged yet — your first settled sale will appear here.</p>
            ) : (
              <div className="overflow-x-auto scroll-thin">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                      <th className="px-5 py-2.5">Reference</th>
                      <th className="px-3 py-2.5">Lot</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-5 py-2.5 text-right">Commission</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commissionTx.map((t) => (
                      <tr key={t.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                        <td className="px-5 py-3 font-mono text-[12px] font-semibold text-ink-700">{t.ref}</td>
                        <td className="max-w-[240px] truncate px-3 py-3 text-[13px] text-ink-800">{t.auctionTitle ?? t.note}</td>
                        <td className="px-3 py-3"><Badge variant={t.status === "completed" ? "success" : "warning"}>{t.status}</Badge></td>
                        <td className="tnum px-5 py-3 text-right font-semibold text-[#a3241c]">− {formatMoney(Math.abs(t.amount), currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        {/* Calculator */}
        <div className="xl:col-span-5">
          <Panel title="Payout calculator" description="Estimate what you'll receive for a lot at a given hammer price.">
            <div className="space-y-5">
              <div>
                <label htmlFor="calc-hammer" className="label-caps">Expected hammer price (₹)</label>
                <Input id="calc-hammer" type="number" min={0} step={5000} value={hammer} onChange={(e) => setHammer(Math.max(0, Number(e.target.value) || 0))} className="tnum mt-2 text-[15px] font-semibold" />
                <input type="range" min={10000} max={5000000} step={10000} value={Math.min(5000000, hammer)} onChange={(e) => setHammer(Number(e.target.value))} className="mt-3 w-full accent-[#bd9142]" aria-label="Hammer price slider" />
                <div className="mt-1 flex justify-between text-[11px] text-ink-400"><span>₹10,000</span><span>₹50,00,000</span></div>
              </div>
              <div>
                <label htmlFor="calc-rate" className="label-caps">Commission rate (%)</label>
                <Input id="calc-rate" type="number" min={0} max={30} step={0.5} value={rateInput} onChange={(e) => setRateInput(Number(e.target.value))} className="tnum mt-2 w-28" />
                <span className="ml-2 text-[12px] text-ink-400">Your account rate is {rate}%</span>
              </div>

              <div className="rounded-xl bg-ink-950 p-5 text-paper-50">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-gold-400"><Calculator className="size-3.5" /> Estimate</div>
                <dl className="mt-4 space-y-2.5 text-[13.5px]">
                  <div className="flex justify-between"><dt className="text-ink-300">Hammer price</dt><dd className="tnum font-semibold">{formatMoney(hammer, currency)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-300">Commission at {calcRate}%</dt><dd className="tnum font-semibold text-gold-300">− {formatMoney(calcCommission, currency)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-300">GST on commission (18%)</dt><dd className="tnum text-ink-300">{formatMoney(gst, currency)}</dd></div>
                  <div className="flex justify-between border-t border-white/15 pt-2.5"><dt className="font-semibold">Net payout to you</dt><dd className="tnum font-display text-xl font-semibold text-gold-300">{formatMoney(netPayout, currency)}</dd></div>
                </dl>
                <p className="mt-3 text-[11.5px] leading-relaxed text-ink-300">Commission quoted as inclusive of GST; the split above is illustrative. Buyer&apos;s premium of {BUYER_PREMIUM_PCT}% is charged to the buyer separately.</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm"><Link href="/seller/auctions">View my lots</Link></Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    toast.success("Estimate copied", { description: `At a ${formatMoney(hammer, currency)} hammer, your net payout is about ${formatMoney(netPayout, currency)}.` });
                  }}
                >
                  Save estimate
                </Button>
              </div>
            </div>
          </Panel>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[["No listing fee", "₹0"], ["No unsold charge", "₹0"], ["Payout cycle", "T+5"]].map(([l, v]) => (
              <div key={l} className="rounded-lg border border-border bg-card p-4">
                <p className="font-display text-2xl font-semibold text-ink-900">{v}</p>
                <p className="mt-1 text-[11px] leading-snug text-ink-500">{l}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-[11.5px] text-ink-400">Illustrative figures — {formatNumber(sold.length)} sold lots on record.</p>
        </div>
      </div>
    </div>
  );
}
