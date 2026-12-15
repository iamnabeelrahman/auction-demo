"use client";

import * as React from "react";
import { Bell, Check, CreditCard, Globe, Image as ImageIcon, IndianRupee, Info, Lock, Mail, Palette, RotateCcw, Save, Settings, Wrench } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { GALLERY_PATHS } from "@/components/forms/auction-form";
import { SmartImage } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/dialog";
import { PERMISSIONS } from "@/lib/constants";
import { CURRENCIES, cn } from "@/lib/utils";
import type { PlatformSettings } from "@/types";

type SectionKey = keyof PlatformSettings;
const DEFAULTS_HINT = "Changes are saved to your browser and applied across the marketplace immediately.";

function ToggleRow({ title, desc, checked, onChange, disabled }: { title: string; desc: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div>
        <p className="text-[13.5px] font-semibold text-ink-900">{title}</p>
        <p className="mt-0.5 text-[12.5px] text-ink-500">{desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={title} />
    </li>
  );
}

export default function AdminSettingsPage() {
  const actor = useCurrentActor();
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const canEdit = hasPermission(actor, "settings.edit");

  // Draft copies per section, committed with the Save button (except toggles that should persist immediately? keep consistent: all staged).
  const [general, setGeneral] = React.useState(settings.general);
  const [branding, setBranding] = React.useState(settings.branding);
  const [locale, setLocale] = React.useState(settings.locale);
  const [auction, setAuction] = React.useState(settings.auction);
  const [notifications, setNotifications] = React.useState(settings.notifications);
  const [payments, setPayments] = React.useState(settings.payments);
  const [email, setEmail] = React.useState(settings.email);
  const [dirty, setDirty] = React.useState<Record<SectionKey, boolean>>({ general: false, branding: false, locale: false, auction: false, notifications: false, payments: false, email: false });
  const [resetOpen, setResetOpen] = React.useState(false);
  const [errs, setErrs] = React.useState<Record<string, string>>({});

  // Re-sync drafts when the store changes externally (e.g. reset / currency change elsewhere)
  React.useEffect(() => { setLocale(settings.locale); }, [settings.locale]);
  React.useEffect(() => { setBranding(settings.branding); }, [settings.branding]);
  React.useEffect(() => { setGeneral(settings.general); }, [settings.general]);

  const edit = <K extends SectionKey>(key: K, patch: Partial<PlatformSettings[K]>, setter: React.Dispatch<React.SetStateAction<PlatformSettings[K]>>) => {
    if (!canEdit) { toast.info("Your role has view-only access to platform settings"); return; }
    setter((prev) => ({ ...prev, ...patch }));
    setDirty((d) => ({ ...d, [key]: true }));
  };

  const save = (key: SectionKey, value: PlatformSettings[SectionKey]) => {
    if (key === "general") {
      const g = value as PlatformSettings["general"];
      const e: Record<string, string> = {};
      if (g.siteName.trim().length < 3) e.siteName = "Site name is required";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g.supportEmail)) e.supportEmail = "Enter a valid support email";
      setErrs(e);
      if (Object.keys(e).length) { toast.error("Please fix the highlighted fields"); return; }
    }
    updateSettings(key, value as never);
    setDirty((d) => ({ ...d, [key]: false }));
    toast.success(`${key.charAt(0).toUpperCase() + key.slice(1)} settings saved`, { description: DEFAULTS_HINT });
  };

  const revert = <K extends SectionKey>(key: K, setter: React.Dispatch<React.SetStateAction<PlatformSettings[K]>>) => {
    setter(settings[key]);
    setDirty((d) => ({ ...d, [key]: false }));
    setErrs({});
    toast.info("Unsaved changes discarded");
  };

  const saveBar = (key: SectionKey, onSave: () => void, onRevert: () => void) => (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-4 sm:flex-row">
      <p className="text-[12.5px] text-ink-500">{dirty[key] ? <span className="font-semibold text-gold-800">You have unsaved changes</span> : canEdit ? "All changes saved" : "View-only access for your role"}</p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={!dirty[key]} onClick={onRevert}><RotateCcw className="size-3.5" /> Discard</Button>
        <Button variant="gold" size="sm" disabled={!dirty[key] || !canEdit} onClick={onSave}><Save className="size-3.5" /> Save {key} settings</Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System"
        title="Platform settings"
        description="Global configuration for the marketplace — identity, branding, locale, auction rules, notifications, payments and email."
        actions={!canEdit ? <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-ink-600"><Lock className="size-3.5" /> View only — requires settings.edit</span> : undefined}
      />

      <Tabs defaultValue="general">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="general"><Settings className="mr-1.5 size-3.5" /> General</TabsTrigger>
          <TabsTrigger value="branding"><Palette className="mr-1.5 size-3.5" /> Branding</TabsTrigger>
          <TabsTrigger value="locale"><Globe className="mr-1.5 size-3.5" /> Locale &amp; currency</TabsTrigger>
          <TabsTrigger value="auction"><IndianRupee className="mr-1.5 size-3.5" /> Auction rules</TabsTrigger>
          <TabsTrigger value="notifications"><Bell className="mr-1.5 size-3.5" /> Notifications</TabsTrigger>
          <TabsTrigger value="payments"><CreditCard className="mr-1.5 size-3.5" /> Payments</TabsTrigger>
          <TabsTrigger value="email"><Mail className="mr-1.5 size-3.5" /> Email</TabsTrigger>
        </TabsList>

        {/* -------------------------------- General ------------------------------- */}
        <TabsContent value="general" className="mt-4">
          <Panel title="General" description="Identity and availability of the marketplace">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="st-site">Site name</Label>
                <Input id="st-site" value={general.siteName} disabled={!canEdit} onChange={(e) => edit("general", { siteName: e.target.value }, setGeneral)} aria-invalid={!!errs.siteName} />
                {errs.siteName && <p className="mt-1 text-[12px] font-medium text-[#a3241c]">{errs.siteName}</p>}
              </Field>
              <Field>
                <Label htmlFor="st-tag">Tagline</Label>
                <Input id="st-tag" value={general.tagline} disabled={!canEdit} onChange={(e) => edit("general", { tagline: e.target.value }, setGeneral)} />
              </Field>
              <Field>
                <Label htmlFor="st-mail">Support email</Label>
                <Input id="st-mail" type="email" value={general.supportEmail} disabled={!canEdit} onChange={(e) => edit("general", { supportEmail: e.target.value }, setGeneral)} aria-invalid={!!errs.supportEmail} />
                {errs.supportEmail && <p className="mt-1 text-[12px] font-medium text-[#a3241c]">{errs.supportEmail}</p>}
              </Field>
              <Field>
                <Label htmlFor="st-phone">Support phone</Label>
                <Input id="st-phone" value={general.supportPhone} disabled={!canEdit} onChange={(e) => edit("general", { supportPhone: e.target.value }, setGeneral)} />
              </Field>
              <Field className="sm:col-span-2">
                <Label htmlFor="st-addr">Registered address</Label>
                <Textarea id="st-addr" rows={2} value={general.address} disabled={!canEdit} onChange={(e) => edit("general", { address: e.target.value }, setGeneral)} />
              </Field>
            </div>
            <ul className="mt-6 divide-y divide-border/70 border-t border-border/70 pt-4">
              <ToggleRow title="Open for registration" desc="Allow new bidders to create accounts from /register." checked={general.registrationOpen} disabled={!canEdit} onChange={(v) => edit("general", { registrationOpen: v }, setGeneral)} />
              <ToggleRow title="Maintenance mode" desc="Show a maintenance notice on the public website while staff continue to work." checked={general.maintenanceMode} disabled={!canEdit} onChange={(v) => edit("general", { maintenanceMode: v }, setGeneral)} />
            </ul>
            {saveBar("general", () => save("general", general), () => { setErrs({}); revert("general", setGeneral); })}
          </Panel>
        </TabsContent>

        {/* -------------------------------- Branding ------------------------------ */}
        <TabsContent value="branding" className="mt-4">
          <Panel title="Branding" description="Visual identity used across the site">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <Field>
                  <Label htmlFor="st-color">Brand accent colour</Label>
                  <div className="mt-1 flex items-center gap-3">
                    <input id="st-color" type="color" value={branding.brandColor} disabled={!canEdit} onChange={(e) => edit("branding", { brandColor: e.target.value }, setBranding)} className="h-10 w-16 cursor-pointer rounded-md border border-border bg-white p-1" />
                    <Input value={branding.brandColor} disabled={!canEdit} onChange={(e) => edit("branding", { brandColor: e.target.value }, setBranding)} className="w-36 font-mono text-[13px]" aria-label="Brand colour hex" />
                    <div className="flex gap-1.5">
                      {["#bd9142", "#a3241c", "#172744", "#1e7a4e", "#6d4c2f"].map((c) => (
                        <button key={c} type="button" disabled={!canEdit} onClick={() => edit("branding", { brandColor: c }, setBranding)} className={cn("size-7 rounded-full border-2 cursor-pointer", branding.brandColor === c ? "border-ink-900" : "border-transparent")} style={{ background: c }} aria-label={`Use colour ${c}`} />
                      ))}
                    </div>
                  </div>
                  <FieldHint>Used for accents, highlights and chart series defaults.</FieldHint>
                </Field>
                <div>
                  <Label>Logo style</Label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(["monogram", "wordmark"] as const).map((s) => (
                      <button key={s} type="button" disabled={!canEdit} onClick={() => edit("branding", { logoStyle: s }, setBranding)} aria-pressed={branding.logoStyle === s} className={cn("rounded-lg border px-4 py-4 text-left cursor-pointer transition-colors", branding.logoStyle === s ? "border-gold-500 bg-gold-50" : "border-border hover:border-gold-300")}>
                        {s === "monogram" ? (
                          <span className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-ink-950 font-display text-[15px] font-bold text-gold-400">D</span><span className="text-[12.5px] font-semibold text-ink-800">Monogram</span></span>
                        ) : (
                          <span className="flex flex-col"><span className="font-display text-[17px] font-bold leading-none text-ink-950">Darbar</span><span className="text-[8px] font-semibold uppercase tracking-[0.2em] text-gold-700">Auctions</span><span className="mt-1.5 text-[12.5px] font-semibold text-ink-800">Wordmark</span></span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-paper-50 p-4">
                  <p className="label-caps">Live preview</p>
                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-ink-950 p-4">
                    <span className="flex size-10 items-center justify-center rounded-md font-display text-lg font-bold" style={{ background: branding.brandColor, color: "#101b31" }}>D</span>
                    <div>
                      <p className="font-display text-[18px] font-semibold leading-none text-paper-50">{general.siteName}</p>
                      <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em]" style={{ color: branding.brandColor }}>Auctions</p>
                    </div>
                    <span className="ml-auto rounded-md px-3 py-1.5 text-[12px] font-bold text-ink-950" style={{ background: branding.brandColor }}>Place bid</span>
                  </div>
                </div>
              </div>

              <div>
                <Label><ImageIcon className="mr-1 inline size-3.5" /> Homepage hero image</Label>
                <div className="mt-1.5 overflow-hidden rounded-lg border border-border bg-ink-900">
                  <div className="relative aspect-[16/9]"><SmartImage src={branding.heroImage} alt="Hero preview" /></div>
                </div>
                <div className="mt-2 grid max-h-52 grid-cols-6 gap-1.5 overflow-y-auto rounded-lg border border-border bg-paper-50 p-2 scroll-thin sm:grid-cols-8">
                  {["/images/hero/hero-main.jpg", ...GALLERY_PATHS].map((src) => (
                    <button key={src} type="button" disabled={!canEdit} onClick={() => edit("branding", { heroImage: src }, setBranding)} aria-pressed={branding.heroImage === src} aria-label={`Use ${src.split("/").pop()}`} className={cn("relative aspect-square overflow-hidden rounded border-2 bg-ink-900 cursor-pointer", branding.heroImage === src ? "border-gold-500" : "border-transparent hover:border-gold-300")}>
                      <SmartImage src={src} alt="" />
                      {branding.heroImage === src && <span className="absolute inset-0 flex items-center justify-center bg-ink-950/40"><Check className="size-3 text-gold-300" /></span>}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {saveBar("branding", () => save("branding", branding), () => revert("branding", setBranding))}
          </Panel>
        </TabsContent>

        {/* --------------------------------- Locale ------------------------------- */}
        <TabsContent value="locale" className="mt-4">
          <Panel title="Locale, currency & time zone" description="How prices, dates and times are formatted for everyone on the platform">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label>Display currency</Label>
                <Select value={locale.currency} disabled={!canEdit} onValueChange={(v) => edit("locale", { currency: v as PlatformSettings["locale"]["currency"] }, setLocale)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(CURRENCIES).map(([code, meta]) => <SelectItem key={code} value={code}>{meta.label} ({meta.symbol}) · 1 INR = {meta.rate} {code}</SelectItem>)}</SelectContent>
                </Select>
                <FieldHint>All hammer prices are settled in INR; other currencies are converted for display.</FieldHint>
              </Field>
              <Field>
                <Label>Time zone</Label>
                <Select value={locale.timezone} disabled={!canEdit} onValueChange={(v) => edit("locale", { timezone: v }, setLocale)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York", "Asia/Singapore"].map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field>
                <Label>Date format</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["DD MMM YYYY", "MMM DD, YYYY", "YYYY-MM-DD"] as const).map((f) => (
                    <button key={f} type="button" disabled={!canEdit} onClick={() => edit("locale", { dateFormat: f }, setLocale)} aria-pressed={locale.dateFormat === f} className={cn("rounded-md border px-2 py-2 text-[12px] font-semibold cursor-pointer", locale.dateFormat === f ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-600 hover:border-gold-300")}>{f}</button>
                  ))}
                </div>
              </Field>
              <Field>
                <Label>Default language</Label>
                <Select value={locale.language} disabled={!canEdit} onValueChange={(v) => edit("locale", { language: v }, setLocale)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["English (India)", "English (UK)", "हिन्दी (Hindi)"].map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            {saveBar("locale", () => save("locale", locale), () => revert("locale", setLocale))}
          </Panel>
        </TabsContent>

        {/* -------------------------------- Auction ------------------------------- */}
        <TabsContent value="auction" className="mt-4">
          <Panel title="Auction & bidding rules" description="Defaults applied across every sale">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <Label htmlFor="st-inc">Default bid increment (%)</Label>
                <Input id="st-inc" type="number" min={1} max={25} disabled={!canEdit} value={auction.defaultIncrementPct} onChange={(e) => edit("auction", { defaultIncrementPct: Math.max(0, Number(e.target.value) || 0) }, setAuction)} />
                <FieldHint>Used to suggest increments when creating lots.</FieldHint>
              </Field>
              <Field>
                <Label htmlFor="st-prem">Buyer&apos;s premium (%)</Label>
                <Input id="st-prem" type="number" min={0} max={30} step={0.5} disabled={!canEdit} value={auction.buyerPremiumPct} onChange={(e) => edit("auction", { buyerPremiumPct: Math.max(0, Number(e.target.value) || 0) }, setAuction)} />
                <FieldHint>Added to hammer price at checkout.</FieldHint>
              </Field>
              <Field>
                <Label htmlFor="st-anti">Anti-sniping extension (minutes)</Label>
                <Input id="st-anti" type="number" min={1} max={10} disabled={!canEdit || !auction.antiSniping} value={auction.antiSnipingMinutes} onChange={(e) => edit("auction", { antiSnipingMinutes: Math.max(1, Number(e.target.value) || 1) }, setAuction)} />
                <FieldHint>Bids in the final minutes extend the close.</FieldHint>
              </Field>
            </div>
            <ul className="mt-6 divide-y divide-border/70 border-t border-border/70 pt-4">
              <ToggleRow title="Anti-sniping protection" desc="Automatically extend the closing time when a bid arrives in the final moments." checked={auction.antiSniping} disabled={!canEdit} onChange={(v) => edit("auction", { antiSniping: v }, setAuction)} />
              <ToggleRow title="Require KYC to bid" desc="Bidders must complete identity verification before placing a bid." checked={auction.requireKyc} disabled={!canEdit} onChange={(v) => edit("auction", { requireKyc: v }, setAuction)} />
              <ToggleRow title="Auto-approve seller auctions" desc="Publish seller-submitted lots without specialist review." checked={auction.autoApproveAuctions} disabled={!canEdit} onChange={(v) => edit("auction", { autoApproveAuctions: v }, setAuction)} />
            </ul>
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-gold-200 bg-gold-50/70 px-3.5 py-3 text-[12px] leading-relaxed text-ink-700">
              <Info className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
              Buyer&apos;s premium shown at checkout is calculated per lot rules (12% by default). Changing this value updates the default applied to newly created lots.
            </div>
            {saveBar("auction", () => save("auction", auction), () => revert("auction", setAuction))}
          </Panel>
        </TabsContent>

        {/* ----------------------------- Notifications ---------------------------- */}
        <TabsContent value="notifications" className="mt-4">
          <Panel title="Notification rules" description="Which automated alerts the platform sends to bidders. Toggle and save.">
            <ul className="divide-y divide-border/70">
              <ToggleRow title="Outbid alerts" desc="Notify a bidder the moment another bidder overtakes them." checked={notifications.outbid} disabled={!canEdit} onChange={(v) => edit("notifications", { outbid: v }, setNotifications)} />
              <ToggleRow title="Ending soon reminders" desc="Remind watchers and bidders before a lot closes." checked={notifications.endingSoon} disabled={!canEdit} onChange={(v) => edit("notifications", { endingSoon: v }, setNotifications)} />
              <ToggleRow title="Auction won / lost" desc="Congratulations on a win; sympathetic note on a loss." checked={notifications.won} disabled={!canEdit} onChange={(v) => edit("notifications", { won: v }, setNotifications)} />
              <ToggleRow title="Payment reminders" desc="Remind winners to complete checkout within the 7-day window." checked={notifications.payment} disabled={!canEdit} onChange={(v) => edit("notifications", { payment: v }, setNotifications)} />
              <ToggleRow title="Weekly digest" desc="A Monday summary of live lots, results and upcoming sales." checked={notifications.weeklyDigest} disabled={!canEdit} onChange={(v) => edit("notifications", { weeklyDigest: v }, setNotifications)} />
            </ul>
            {saveBar("notifications", () => save("notifications", notifications), () => revert("notifications", setNotifications))}
          </Panel>
        </TabsContent>

        {/* -------------------------------- Payments ------------------------------ */}
        <TabsContent value="payments" className="mt-4">
          <Panel title="Payment methods & settlement" description="Enabled checkout methods and seller payout cadence">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-500">Enabled payment methods</p>
                <div className="grid grid-cols-2 gap-2">
                  {([["upi", "UPI"], ["card", "Credit / debit card"], ["netbanking", "Net banking"], ["wallet", "Wallet balance"]] as const).map(([k, label]) => {
                    const on = payments[k];
                    return (
                      <button key={k} type="button" disabled={!canEdit} onClick={() => edit("payments", { [k]: !on }, setPayments)} aria-pressed={on} className={cn("flex items-center justify-between gap-2 rounded-lg border px-3.5 py-3 text-left text-[13px] font-semibold cursor-pointer", on ? "border-gold-400 bg-gold-50 text-ink-900" : "border-border bg-white text-ink-500 hover:border-gold-300")}>
                        {label}
                        <span className={cn("flex size-4 items-center justify-center rounded border", on ? "border-gold-600 bg-gold-600 text-white" : "border-ink-300")}>{on && <Check className="size-3" />}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-4">
                <Field>
                  <Label>Seller payout cycle</Label>
                  <Select value={payments.payoutCycle} disabled={!canEdit} onValueChange={(v) => edit("payments", { payoutCycle: v as PlatformSettings["payments"]["payoutCycle"] }, setPayments)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{(["Weekly", "Fortnightly", "Monthly"] as const).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <div className="rounded-lg border border-[#bfdfca] bg-[#eef8f1] px-3.5 py-3 text-[12.5px] leading-relaxed text-[#17603c]">
                  <span className="font-semibold">Escrow protection</span> — buyer funds are held until delivery is confirmed before payouts are released.
                </div>
              </div>
            </div>
            <ul className="mt-6 divide-y divide-border/70 border-t border-border/70 pt-4">
              <ToggleRow title="Escrow-protected payments" desc="Hold funds in escrow until the buyer confirms receipt." checked={payments.escrow} disabled={!canEdit} onChange={(v) => edit("payments", { escrow: v }, setPayments)} />
            </ul>
            {saveBar("payments", () => save("payments", payments), () => revert("payments", setPayments))}
          </Panel>
        </TabsContent>

        {/* --------------------------------- Email -------------------------------- */}
        <TabsContent value="email" className="mt-4">
          <Panel title="Email sending" description="Sender identity and footer used for transactional emails">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="em-name">From name</Label>
                <Input id="em-name" value={email.fromName} disabled={!canEdit} onChange={(e) => edit("email", { fromName: e.target.value }, setEmail)} />
              </Field>
              <Field>
                <Label htmlFor="em-addr">From address</Label>
                <Input id="em-addr" type="email" value={email.fromAddress} disabled={!canEdit} onChange={(e) => edit("email", { fromAddress: e.target.value }, setEmail)} />
              </Field>
              <Field>
                <Label htmlFor="em-reply">Reply-to address</Label>
                <Input id="em-reply" type="email" value={email.replyTo} disabled={!canEdit} onChange={(e) => edit("email", { replyTo: e.target.value }, setEmail)} />
              </Field>
              <Field className="sm:col-span-2">
                <Label htmlFor="em-foot">Footer note</Label>
                <Textarea id="em-foot" rows={2} value={email.footerNote} disabled={!canEdit} onChange={(e) => edit("email", { footerNote: e.target.value }, setEmail)} />
                <FieldHint>Shown at the bottom of every automated email.</FieldHint>
              </Field>
            </div>
            <div className="mt-5 rounded-lg border border-border bg-paper-50 p-4">
              <p className="label-caps">Email preview</p>
              <div className="mt-3 overflow-hidden rounded-lg border border-border bg-white">
                <div className="border-b border-border bg-ink-950 px-4 py-3 text-paper-50">
                  <p className="text-[13px] font-semibold">You&apos;ve been outbid on an item you&apos;re watching</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-300">From {email.fromName || "Darbar Auctions"} &lt;{email.fromAddress || "no-reply@auctiondemo.com"}&gt;</p>
                </div>
                <div className="px-4 py-3 text-[12.5px] leading-relaxed text-ink-700">
                  Another bidder has overtaken your bid. Place a higher bid before the lot closes to stay in the running.
                  <p className="mt-3 border-t border-border pt-2 text-[11px] text-ink-400">{email.footerNote || "You are receiving this email because you have an account with us."}</p>
                </div>
              </div>
            </div>
            {saveBar("email", () => save("email", email), () => revert("email", setEmail))}
          </Panel>
        </TabsContent>
      </Tabs>

      {/* Danger zone */}
      {canEdit && (
        <Panel title="Demo & maintenance" description="Prototype controls — affect only your local demo data">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Wrench className="mt-0.5 size-4 shrink-0 text-gold-700" />
              <p className="max-w-xl text-[12.5px] leading-relaxed text-ink-600">Reset restores the entire demo — 53 lots, bidders, sellers, transactions, roles and these settings — to their original state. You will remain signed in.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}><RotateCcw className="size-3.5" /> Reset demo data</Button>
          </div>
        </Panel>
      )}

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset all demo data?"
        description="Every change made in this prototype — bids, listings, payments, content and settings — will be reverted to the original sample state."
        confirmLabel="Reset everything"
        destructive
        onConfirm={() => {
          useAppStore.getState().resetDemo();
          setResetOpen(false);
          toast.success("Demo data restored");
        }}
      />
    </div>
  );
}
