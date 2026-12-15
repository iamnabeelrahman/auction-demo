"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, Globe, Mail, RefreshCw, Smartphone, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CURRENCIES } from "@/lib/utils";

export default function SellerSettingsPage() {
  const actor = useCurrentActor();
  const seller = actor.seller;
  const updateSeller = useAppStore((s) => s.updateSeller);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const currency = useAppStore((s) => s.settings.locale.currency);
  const locale = useAppStore((s) => s.settings.locale);
  const [resetOpen, setResetOpen] = React.useState(false);
  if (!seller) return null;
  const settings = seller.settings ?? {};

  const toggle = (key: "autoPayout" | "emailAlerts" | "bidAlerts", val: boolean, label: string) => {
    const res = updateSeller(seller.id, { settings: { ...settings, [key]: val } });
    if (res.ok) toast.success(`${label} ${val ? "enabled" : "disabled"}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Seller settings" description="Payout preferences, alerts and marketplace display settings." />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <Panel title="Payout & settlement preferences" description="Control how and when your sale proceeds reach you.">
            <ul className="divide-y divide-border/70">
              <li className="flex items-center justify-between gap-4 pb-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-ink-600"><Wallet className="size-4" /></span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink-900">Automatic weekly payout</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-500">Release settled funds every Wednesday without a manual request.</p>
                  </div>
                </div>
                <Switch checked={!!settings.autoPayout} onCheckedChange={(v) => toggle("autoPayout", v, "Automatic payouts")} aria-label="Automatic weekly payout" />
              </li>
              <li className="flex items-center justify-between gap-4 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-ink-600"><Mail className="size-4" /></span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink-900">Email alerts</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-500">Sale confirmations, settlement statements and buyer messages by email.</p>
                  </div>
                </div>
                <Switch checked={!!settings.emailAlerts} onCheckedChange={(v) => toggle("emailAlerts", v, "Email alerts")} aria-label="Email alerts" />
              </li>
              <li className="flex items-center justify-between gap-4 pt-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-ink-600"><Smartphone className="size-4" /></span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink-900">Bid activity alerts</p>
                    <p className="mt-0.5 text-[12.5px] text-ink-500">Get notified on every bid, outbid and final-minute extension on your lots.</p>
                  </div>
                </div>
                <Switch checked={!!settings.bidAlerts} onCheckedChange={(v) => toggle("bidAlerts", v, "Bid activity alerts")} aria-label="Bid activity alerts" />
              </li>
            </ul>
          </Panel>

          <Panel title="Display preferences" description="How prices and times are shown to you in this dashboard.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[13px] font-semibold text-ink-900">Display currency</p>
                <p className="mt-0.5 mb-2 text-[12px] text-ink-500">Settlements are always made in INR.</p>
                <Select value={currency} onValueChange={(v) => { updateSettings("locale", { currency: v as typeof currency }); toast.success(`Display currency set to ${v}`); }}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(CURRENCIES).map(([code, meta]) => <SelectItem key={code} value={code}>{meta.label} ({meta.symbol})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-900">Time zone</p>
                <p className="mt-0.5 mb-2 text-[12px] text-ink-500">Auction open and close times are shown in your local zone.</p>
                <div className="flex h-10 items-center gap-2 rounded-md border border-input bg-paper-50 px-3 text-[13px] text-ink-700"><Globe className="size-4 text-ink-400" /> {locale.timezone}</div>
              </div>
            </div>
          </Panel>

          <Panel title="Seller account" description="Business identity and verification">
            <dl className="grid gap-4 sm:grid-cols-2 text-[13px]">
              <div><dt className="label-caps">Registered business</dt><dd className="mt-1 font-semibold text-ink-900">{seller.name}</dd></div>
              <div><dt className="label-caps">GSTIN</dt><dd className="mt-1 font-mono text-[12.5px] font-semibold text-ink-900">{seller.gstin}</dd></div>
              <div><dt className="label-caps">PAN</dt><dd className="mt-1 font-mono text-[12.5px] font-semibold text-ink-900">{seller.pan}</dd></div>
              <div><dt className="label-caps">Verification</dt><dd className="mt-1"><Building2 className="mr-1 inline size-3.5 text-[#17603c]" /> <span className="font-semibold capitalize text-ink-900">{seller.verification}</span></dd></div>
            </dl>
            <Button asChild variant="outline" size="sm" className="mt-4"><Link href="/seller/profile">Edit seller profile</Link></Button>
          </Panel>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <Panel title="Demo data" description="Everything here lives in your browser.">
            <p className="text-[12.5px] leading-relaxed text-ink-600">Resetting restores the original sample catalogue, auctions, requests and payments across all demo roles.</p>
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setResetOpen(true)}><Trash2 className="size-3.5" /> Reset demo data</Button>
          </Panel>
          <Panel title="Seller handbook" description="Quick links">
            <ul className="space-y-2.5 text-[13px]">
              <li><Link href="/how-it-works" className="font-medium text-ink-700 hover:text-gold-800 hover:underline">How selling works</Link></li>
              <li><Link href="/seller/commissions" className="font-medium text-ink-700 hover:text-gold-800 hover:underline">Commission schedule</Link></li>
              <li><Link href="/contact" className="font-medium text-ink-700 hover:text-gold-800 hover:underline">Contact your specialist</Link></li>
            </ul>
            <p className="mt-4 flex items-center gap-1.5 text-[11.5px] text-ink-400"><RefreshCw className="size-3.5" /> Settings save automatically.</p>
          </Panel>
        </div>
      </div>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogDescription>All listings, bids, requests and settings across the demo will return to their original state.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { resetDemo(); setResetOpen(false); toast.success("Demo data restored"); }}>Reset everything</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
