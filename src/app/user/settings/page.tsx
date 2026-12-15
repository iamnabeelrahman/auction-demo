"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Globe, LogOut, Mail, MessageSquare, Moon, RefreshCw, ShieldAlert, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { useCurrency } from "@/hooks/useData";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CURRENCIES } from "@/lib/utils";

type PrefKey = "outbid" | "endingSoon" | "newsletter" | "smsAlerts" | "twoFactor";

const PREF_META: { key: PrefKey; title: string; desc: string; icon: React.ElementType }[] = [
  { key: "outbid", title: "Outbid alerts", desc: "Email and push the moment another bidder overtakes you.", icon: Bell },
  { key: "endingSoon", title: "Ending soon reminders", desc: "A reminder 24 hours and 1 hour before a watched lot closes.", icon: RefreshCw },
  { key: "newsletter", title: "Sale previews & newsletter", desc: "Monthly catalogue previews and specialist picks.", icon: Mail },
  { key: "smsAlerts", title: "SMS alerts", desc: "Time-critical alerts by SMS on your registered mobile.", icon: Smartphone },
  { key: "twoFactor", title: "Two-factor authentication", desc: "Require an OTP on every new sign-in (simulated).", icon: ShieldAlert },
];

export default function BidderSettingsPage() {
  const actor = useCurrentActor();
  const user = actor.user;
  const router = useRouter();
  const updateUser = useAppStore((s) => s.updateUser);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const logout = useAppStore((s) => s.logout);
  const currency = useCurrency();
  const locale = useAppStore((s) => s.settings.locale);
  const [resetOpen, setResetOpen] = React.useState(false);

  const prefs = user?.preferences ?? {};
  const togglePref = (key: PrefKey, val: boolean) => {
    if (!user) return;
    const res = updateUser(user.id, { preferences: { ...prefs, [key]: val } });
    if (res.ok) toast.success(`${PREF_META.find((p) => p.key === key)?.title} ${val ? "enabled" : "disabled"}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Settings" title="Account settings" description="Notification preferences, display currency, security and demo data controls." />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <Panel title="Notification preferences" description="Choose how Darbar Auctions keeps you informed. Changes save instantly.">
            <ul className="divide-y divide-border/70">
              {PREF_META.map((p) => (
                <li key={p.key} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-ink-600"><p.icon className="size-4" /></span>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink-900">{p.title}</p>
                      <p className="mt-0.5 text-[12.5px] text-ink-500">{p.desc}</p>
                    </div>
                  </div>
                  <Switch checked={!!prefs[p.key]} onCheckedChange={(v) => togglePref(p.key, v)} aria-label={p.title} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Display preferences" description="Applies to how prices and dates are shown to you across the marketplace.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[13px] font-semibold text-ink-900">Display currency</p>
                <p className="mt-0.5 mb-2 text-[12px] text-ink-500">Hammer prices are always settled in INR.</p>
                <Select value={currency} onValueChange={(v) => { updateSettings("locale", { currency: v as typeof currency }); toast.success(`Display currency set to ${v}`); }}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CURRENCIES).map(([code, meta]) => (
                      <SelectItem key={code} value={code}>{meta.label} ({meta.symbol})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink-900">Time zone</p>
                <p className="mt-0.5 mb-2 text-[12px] text-ink-500">All auction close times are shown in your local zone.</p>
                <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-paper-50 px-3 text-[13px] text-ink-700">
                  <Globe className="size-4 text-ink-400" /> {locale.timezone}
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="Login & security" description="Manage how you sign in to your bidder account.">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[13.5px] font-semibold text-ink-900">Password</p>
                <p className="mt-0.5 text-[12.5px] text-ink-500">Last changed 3 months ago. Update it from your profile.</p>
              </div>
              <Button asChild variant="outline" size="sm"><Link href="/user/profile">Change password</Link></Button>
            </div>
            <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[13.5px] font-semibold text-ink-900">Active sessions</p>
                <p className="mt-0.5 text-[12.5px] text-ink-500">This browser · Mumbai, IN · signed in just now</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  logout();
                  toast.success("Signed out of all sessions");
                  router.push("/login");
                }}
              >
                <LogOut className="size-3.5" /> Sign out everywhere
              </Button>
            </div>
          </Panel>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <Panel title="Demo data" description="This prototype stores everything in your browser.">
            <p className="text-[12.5px] leading-relaxed text-ink-600">
              Bids, profiles, watchlists and settings are saved to <span className="font-mono text-[11.5px] text-ink-800">localStorage</span>. Resetting restores the original sample catalogue — 53 lots, 24 bidders and the demo accounts.
            </p>
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => setResetOpen(true)}><Trash2 className="size-3.5" /> Reset demo data</Button>
          </Panel>
          <Panel title="Need a hand?" description="Our concierge desk is available six days a week.">
            <ul className="space-y-2.5 text-[13px]">
              <li className="flex items-center gap-2 text-ink-700"><MessageSquare className="size-4 text-gold-700" /> <Link href="/contact" className="font-medium hover:text-gold-800 hover:underline">Contact the auction desk</Link></li>
              <li className="flex items-center gap-2 text-ink-700"><Bell className="size-4 text-gold-700" /> <Link href="/faq" className="font-medium hover:text-gold-800 hover:underline">Frequently asked questions</Link></li>
              <li className="flex items-center gap-2 text-ink-700"><Moon className="size-4 text-gold-700" /> <Link href="/how-it-works" className="font-medium hover:text-gold-800 hover:underline">How bidding works</Link></li>
            </ul>
          </Panel>
        </div>
      </div>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogDescription>All bids, watchlist changes, profile edits and settings in this browser will be restored to their original demo state. You will remain signed in.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetDemo();
                setResetOpen(false);
                toast.success("Demo data restored", { description: "The catalogue and demo accounts have been reset." });
              }}
            >
              Reset everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
