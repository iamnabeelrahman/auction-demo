"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown, ArrowUp, Check, Eye, EyeOff, FileText, HelpCircle, Image as ImageIcon, LayoutTemplate, Megaphone, PencilLine, Plus, Save, Send, Star, Trash2, X,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { Panel } from "@/components/dashboards/widgets";
import { GALLERY_PATHS } from "@/components/forms/auction-form";
import { SmartImage } from "@/components/shared/smart-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, ConfirmDialog } from "@/components/ui/dialog";
import { Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { formatDate, formatDateTimeShort, formatMoney, slugify, cn } from "@/lib/utils";
import type { Announcement, CmsBanner, CmsPage, Faq } from "@/types";

const PLACEMENTS: CmsBanner["placement"][] = ["Homepage Hero", "Featured Strip", "Category Banner"];
const FAQ_CATS: Faq["category"][] = ["Buying", "Selling", "Payments", "Account"];

export default function AdminCmsPage() {
  const actor = useCurrentActor();
  const currency = useCurrency();
  const cms = useAppStore((s) => s.cms);
  const auctions = useAppStore((s) => s.auctions);
  const saveBanner = useAppStore((s) => s.saveBanner);
  const deleteBanner = useAppStore((s) => s.deleteBanner);
  const toggleBanner = useAppStore((s) => s.toggleBanner);
  const setFeaturedIds = useAppStore((s) => s.setFeaturedIds);
  const savePage = useAppStore((s) => s.savePage);
  const deletePage = useAppStore((s) => s.deletePage);
  const saveFaq = useAppStore((s) => s.saveFaq);
  const deleteFaq = useAppStore((s) => s.deleteFaq);
  const toggleFaqPublished = useAppStore((s) => s.toggleFaqPublished);
  const toggleHomeSection = useAppStore((s) => s.toggleHomeSection);
  const moveHomeSection = useAppStore((s) => s.moveHomeSection);
  const sendAnnouncement = useAppStore((s) => s.sendAnnouncement);
  const canEdit = hasPermission(actor, "cms.edit") || hasPermission(actor, "cms.publish");

  // ---- banners -------------------------------------------------------------
  const [bannerOpen, setBannerOpen] = React.useState(false);
  const [bannerEdit, setBannerEdit] = React.useState<CmsBanner | null>(null);
  const [bannerForm, setBannerForm] = React.useState({ title: "", subtitle: "", eyebrow: "", ctaLabel: "Explore", ctaHref: "/auctions", image: GALLERY_PATHS[0], placement: "Featured Strip" as CmsBanner["placement"], active: true });
  const [bannerErr, setBannerErr] = React.useState<Record<string, string>>({});
  const [bannerDelete, setBannerDelete] = React.useState<CmsBanner | null>(null);

  const openBanner = (b?: CmsBanner) => {
    if (b) { setBannerEdit(b); setBannerForm({ title: b.title, subtitle: b.subtitle, eyebrow: b.eyebrow, ctaLabel: b.ctaLabel, ctaHref: b.ctaHref, image: b.image, placement: b.placement, active: b.active }); }
    else { setBannerEdit(null); setBannerForm({ title: "", subtitle: "", eyebrow: "Curated sale", ctaLabel: "Explore the sale", ctaHref: "/auctions", image: GALLERY_PATHS[0], placement: "Featured Strip", active: true }); }
    setBannerErr({}); setBannerOpen(true);
  };
  const submitBanner = () => {
    const e: Record<string, string> = {};
    if (bannerForm.title.trim().length < 3) e.title = "Banner title is required";
    if (bannerForm.subtitle.trim().length < 6) e.subtitle = "Add a short subtitle";
    if (bannerForm.eyebrow.trim().length < 2) e.eyebrow = "Add an eyebrow label";
    if (!bannerForm.ctaHref.startsWith("/")) e.ctaHref = "Links should start with /";
    setBannerErr(e);
    if (Object.keys(e).length) return;
    const res = saveBanner({ ...(bannerEdit ? { id: bannerEdit.id } : {}), ...bannerForm, title: bannerForm.title.trim() });
    if (res.ok) { toast.success(res.message); setBannerOpen(false); } else toast.error(res.message);
  };

  // ---- featured ------------------------------------------------------------
  const [featuredDraft, setFeaturedDraft] = React.useState<string[]>(cms.featuredIds);
  const [featuredDirty, setFeaturedDirty] = React.useState(false);
  React.useEffect(() => { setFeaturedDraft(cms.featuredIds); setFeaturedDirty(false); }, [cms.featuredIds]);
  const toggleFeatured = (id: string) => {
    if (!canEdit) return;
    setFeaturedDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : d.length >= 8 ? (toast.info("You can feature up to 8 lots at a time"), d) : [...d, id]));
    setFeaturedDirty(true);
  };
  const featuredCandidates = auctions.filter((a) => a.status === "live" || a.status === "upcoming");

  // ---- pages ---------------------------------------------------------------
  const [pageOpen, setPageOpen] = React.useState(false);
  const [pageEdit, setPageEdit] = React.useState<CmsPage | null>(null);
  const [pageForm, setPageForm] = React.useState({ title: "", slug: "", excerpt: "", body: "", status: "draft" as CmsPage["status"] });
  const [pageErr, setPageErr] = React.useState<Record<string, string>>({});
  const [pageDelete, setPageDelete] = React.useState<CmsPage | null>(null);
  const openPage = (p?: CmsPage) => {
    if (p) { setPageEdit(p); setPageForm({ title: p.title, slug: p.slug, excerpt: p.excerpt, body: p.body, status: p.status }); }
    else { setPageEdit(null); setPageForm({ title: "", slug: "", excerpt: "", body: "", status: "draft" }); }
    setPageErr({}); setPageOpen(true);
  };
  const submitPage = () => {
    const e: Record<string, string> = {};
    if (pageForm.title.trim().length < 3) e.title = "Page title is required";
    const slug = slugify(pageForm.slug || pageForm.title);
    if (!slug) e.slug = "Enter a URL slug";
    else if (cms.pages.some((p) => p.slug === slug && p.id !== pageEdit?.id)) e.slug = "This slug is already used by another page";
    if (pageForm.excerpt.trim().length < 10) e.excerpt = "Add a short excerpt (10+ characters)";
    if (pageForm.body.trim().length < 40) e.body = "The page body needs at least 40 characters";
    setPageErr(e);
    if (Object.keys(e).length) return;
    const res = savePage({ ...(pageEdit ? { id: pageEdit.id } : {}), title: pageForm.title.trim(), slug, excerpt: pageForm.excerpt.trim(), body: pageForm.body.trim(), status: pageForm.status });
    if (res.ok) { toast.success(res.message, { description: pageForm.status === "published" ? "Live on the public site." : "Saved as draft — not visible publicly." }); setPageOpen(false); } else toast.error(res.message);
  };

  // ---- FAQs ----------------------------------------------------------------
  const [faqOpen, setFaqOpen] = React.useState(false);
  const [faqEdit, setFaqEdit] = React.useState<Faq | null>(null);
  const [faqForm, setFaqForm] = React.useState({ question: "", answer: "", category: "Buying" as Faq["category"], published: true });
  const [faqErr, setFaqErr] = React.useState<Record<string, string>>({});
  const [faqDelete, setFaqDelete] = React.useState<Faq | null>(null);
  const openFaq = (f?: Faq) => {
    if (f) { setFaqEdit(f); setFaqForm({ question: f.question, answer: f.answer, category: f.category, published: f.published }); }
    else { setFaqEdit(null); setFaqForm({ question: "", answer: "", category: "Buying", published: true }); }
    setFaqErr({}); setFaqOpen(true);
  };
  const submitFaq = () => {
    const e: Record<string, string> = {};
    if (faqForm.question.trim().length < 8) e.question = "Question should be at least 8 characters";
    if (faqForm.answer.trim().length < 20) e.answer = "Answer should be at least 20 characters";
    setFaqErr(e);
    if (Object.keys(e).length) return;
    const res = saveFaq({ ...(faqEdit ? { id: faqEdit.id } : {}), ...faqForm, question: faqForm.question.trim(), answer: faqForm.answer.trim() });
    if (res.ok) { toast.success(res.message); setFaqOpen(false); } else toast.error(res.message);
  };

  // ---- announcements -------------------------------------------------------
  const [annForm, setAnnForm] = React.useState({ title: "", message: "", audience: "All Users" as Announcement["audience"], channels: ["In-app"] as string[] });
  const [annErr, setAnnErr] = React.useState<Record<string, string>>({});
  const [confirmSend, setConfirmSend] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const submitAnnouncement = async () => {
    const e: Record<string, string> = {};
    if (annForm.title.trim().length < 5) e.title = "Give the announcement a clear title";
    if (annForm.message.trim().length < 20) e.message = "Write a message of at least 20 characters";
    if (annForm.channels.length === 0) e.channels = "Pick at least one channel";
    setAnnErr(e);
    if (Object.keys(e).length) return;
    setSending(true);
    await new Promise((r) => setTimeout(r, 500));
    const res = sendAnnouncement({ title: annForm.title.trim(), message: annForm.message.trim(), audience: annForm.audience, channels: annForm.channels });
    setSending(false);
    if (res.ok) { toast.success(res.message, { description: "Delivered to the selected audience's notification centre." }); setAnnForm({ title: "", message: "", audience: "All Users", channels: ["In-app"] }); setConfirmSend(false); setAnnCreated(true); }
    else toast.error(res.message);
  };
  const [annCreated, setAnnCreated] = React.useState(false);

  const sections = [...cms.sections].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="CMS management"
        description="Everything shown on the public website — homepage banners, featured lots, page copy, FAQs and announcements."
        actions={<Button asChild variant="outline" size="sm"><Link href="/" target="_blank"><Eye /> Preview website</Link></Button>}
      />

      <Tabs defaultValue="banners">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="banners">Banners</TabsTrigger>
          <TabsTrigger value="featured">Featured lots</TabsTrigger>
          <TabsTrigger value="sections">Homepage</TabsTrigger>
          <TabsTrigger value="pages">Static pages</TabsTrigger>
          <TabsTrigger value="faqs">FAQs</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
        </TabsList>

        {/* ------------------------------- Banners ------------------------------ */}
        <TabsContent value="banners" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">{cms.banners.filter((b) => b.active).length} active of {cms.banners.length} banners · shown on the homepage and category pages</p>
            <Button variant="gold" size="sm" disabled={!canEdit} onClick={() => openBanner()}><Plus /> Add banner</Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {cms.banners.map((b) => (
              <article key={b.id} className={cn("overflow-hidden rounded-lg border bg-card shadow-xs", b.active ? "border-border" : "border-dashed border-ink-300")}>
                <div className="relative h-40 bg-ink-900">
                  <SmartImage src={b.image} alt={b.title} imgClassName={b.active ? "" : "grayscale"} />
                  <div className="absolute inset-0 bg-gradient-to-r from-ink-950/85 via-ink-950/50 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-center p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-400">{b.eyebrow}</p>
                    <p className="mt-1 max-w-[80%] font-display text-[20px] font-semibold leading-tight text-paper-50">{b.title}</p>
                    <p className="mt-1 max-w-[80%] text-[12px] text-ink-200">{b.subtitle}</p>
                    <span className="mt-2.5 inline-flex w-fit rounded-md bg-gold-500 px-2.5 py-1 text-[11px] font-bold text-ink-950">{b.ctaLabel}</span>
                  </div>
                  <div className="absolute top-2.5 right-3 flex gap-1.5">
                    <Badge variant={b.active ? "success" : "muted"}>{b.active ? "Active" : "Inactive"}</Badge>
                    <Badge variant="dark">{b.placement}</Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 p-3.5">
                  <span className="truncate text-[11.5px] text-ink-400">CTA → <span className="font-mono text-ink-600">{b.ctaHref}</span></span>
                  <div className="flex items-center gap-1.5">
                    <label className="flex items-center gap-1.5 text-[11.5px] text-ink-500">
                      {b.active ? "On" : "Off"}
                      <Switch checked={b.active} disabled={!canEdit} onCheckedChange={() => { toggleBanner(b.id); toast.success(`${b.title} ${b.active ? "deactivated" : "activated"}`); }} aria-label={`Toggle banner ${b.title}`} />
                    </label>
                    <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => openBanner(b)} aria-label={`Edit ${b.title}`}><PencilLine className="size-4" /></Button>
                    <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => setBannerDelete(b)} aria-label={`Delete ${b.title}`}><Trash2 className="size-4" /></Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </TabsContent>

        {/* ------------------------------- Featured ----------------------------- */}
        <TabsContent value="featured" className="mt-4">
          <Panel
            title="Featured lots on the homepage"
            description={`Choose up to 8 live or upcoming lots for the Featured Auction banner. ${featuredDraft.length}/8 selected.`}
            action={
              <>
                {featuredDirty && <Badge variant="warning">Unsaved</Badge>}
                <Button size="sm" variant="outline" disabled={!featuredDirty} onClick={() => { setFeaturedDraft(cms.featuredIds); setFeaturedDirty(false); }}>Revert</Button>
                <Button size="sm" variant="gold" disabled={!featuredDirty || !canEdit} onClick={() => { setFeaturedIds(featuredDraft); setFeaturedDirty(false); toast.success("Featured lots updated", { description: "The homepage featured banner now shows your selection." }); }}><Save className="size-3.5" /> Save selection</Button>
              </>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {featuredCandidates.map((a) => {
                const on = featuredDraft.includes(a.id);
                return (
                  <button key={a.id} type="button" disabled={!canEdit} onClick={() => toggleFeatured(a.id)} aria-pressed={on} className={cn("flex items-center gap-3 rounded-lg border p-3 text-left transition-all", on ? "border-gold-400 bg-gold-50/70" : "border-border bg-white hover:border-gold-300", canEdit ? "cursor-pointer" : "cursor-default")}>
                    <span className="relative block h-16 w-20 shrink-0 overflow-hidden rounded-md bg-ink-900">
                      <SmartImage src={a.images[0]} alt="" />
                      {on && <span className="absolute inset-0 flex items-center justify-center bg-ink-950/45"><span className="flex size-6 items-center justify-center rounded-full bg-gold-500 text-ink-950"><Check className="size-3.5" /></span></span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink-900">{a.title}</span>
                      <span className="block text-[11.5px] text-ink-400">Lot {a.lotRef} · <span className="capitalize">{a.status}</span></span>
                      <span className="tnum mt-1 block text-[12.5px] font-semibold text-ink-800">{formatMoney(a.currentBid || a.startingPrice, currency)}</span>
                    </span>
                    {a.featured && <Star className="size-4 shrink-0 fill-gold-500 text-gold-500" aria-label="Flagged as featured" />}
                  </button>
                );
              })}
            </div>
          </Panel>
        </TabsContent>

        {/* ------------------------------- Sections ----------------------------- */}
        <TabsContent value="sections" className="mt-4">
          <Panel title="Homepage sections" description="Show, hide and reorder the sections that make up the homepage. Changes are saved immediately.">
            <ul className="space-y-2.5">
              {sections.map((s, idx) => (
                <li key={s.id} className={cn("flex items-center gap-4 rounded-lg border px-4 py-3", s.visible ? "border-border bg-white" : "border-dashed border-ink-300 bg-paper-50")}>
                  <span className="tnum flex size-8 shrink-0 items-center justify-center rounded-md bg-paper-200 text-[12px] font-bold text-ink-600">{String(idx + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-ink-900">{s.name} {!s.visible && <span className="ml-1 text-[11px] font-medium text-ink-400">(hidden)</span>}</p>
                    <p className="truncate text-[12px] text-ink-500">{s.description}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="icon-sm" variant="ghost" disabled={!canEdit || idx === 0} onClick={() => moveHomeSection(s.id, -1)} aria-label={`Move ${s.name} up`} title="Move up"><ArrowUp className="size-4" /></Button>
                    <Button size="icon-sm" variant="ghost" disabled={!canEdit || idx === sections.length - 1} onClick={() => moveHomeSection(s.id, 1)} aria-label={`Move ${s.name} down`} title="Move down"><ArrowDown className="size-4" /></Button>
                    <Switch checked={s.visible} disabled={!canEdit} onCheckedChange={() => { toggleHomeSection(s.id); toast.success(`${s.name} ${s.visible ? "hidden from" : "shown on"} the homepage`); }} aria-label={`Toggle ${s.name}`} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12px] text-ink-400">The hero and footer are always shown. Section order is stored with the demo data in your browser.</p>
          </Panel>
        </TabsContent>

        {/* ------------------------------- Pages -------------------------------- */}
        <TabsContent value="pages" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">{cms.pages.filter((p) => p.status === "published").length} published of {cms.pages.length} pages · published pages are live on the public site</p>
            <Button variant="gold" size="sm" disabled={!canEdit} onClick={() => openPage()}><Plus /> New page</Button>
          </div>
          <Panel padded={false}>
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                    <th className="px-5 py-3">Page</th>
                    <th className="px-3 py-3">URL</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Last updated</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {cms.pages.map((p) => {
                    const href = p.slug === "about-us" ? "/about" : p.slug === "how-it-works" ? "/how-it-works" : p.slug === "terms" ? "/terms" : p.slug === "privacy" ? "/privacy" : `/p/${p.slug}`;
                    return (
                      <tr key={p.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                        <td className="px-5 py-3">
                          <p className="text-[13px] font-semibold text-ink-900">{p.title}</p>
                          <p className="max-w-[300px] truncate text-[11.5px] text-ink-400">{p.excerpt}</p>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11.5px] text-ink-600">{href}</td>
                        <td className="px-3 py-3"><Badge variant={p.status === "published" ? "success" : "warning"}>{p.status === "published" ? "Published" : "Draft"}</Badge></td>
                        <td className="px-3 py-3 text-[12px] text-ink-500">{formatDate(p.updatedAt, { withTime: true })}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {p.status === "published" && <Button asChild size="sm" variant="ghost"><Link href={href} target="_blank"><Eye className="size-3.5" /> View</Link></Button>}
                            <Button size="sm" variant="outline" disabled={!canEdit} onClick={() => openPage(p)}><PencilLine className="size-3.5" /> Edit</Button>
                            <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => setPageDelete(p)} aria-label={`Delete ${p.title}`}><Trash2 className="size-4" /></Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        {/* -------------------------------- FAQs -------------------------------- */}
        <TabsContent value="faqs" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-500">{cms.faqs.filter((f) => f.published).length} published of {cms.faqs.length} FAQs · shown on the homepage, /faq and /how-it-works</p>
            <Button variant="gold" size="sm" disabled={!canEdit} onClick={() => openFaq()}><Plus /> Add FAQ</Button>
          </div>
          <Panel padded={false}>
            <ul className="divide-y divide-border/70">
              {cms.faqs.map((f) => (
                <li key={f.id} className="flex items-start gap-4 px-5 py-4">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-paper-50 text-ink-500"><HelpCircle className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-ink-900">{f.question}</p>
                    <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-600">{f.answer}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <Badge variant="outline">{f.category}</Badge>
                      <Badge variant={f.published ? "success" : "muted"}>{f.published ? "Published" : "Hidden"}</Badge>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Switch checked={f.published} disabled={!canEdit} onCheckedChange={() => { toggleFaqPublished(f.id); toast.success(`FAQ ${f.published ? "hidden" : "published"}`); }} aria-label={`Toggle publish for ${f.question}`} />
                    <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => openFaq(f)} aria-label={`Edit FAQ`}><PencilLine className="size-4" /></Button>
                    <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => setFaqDelete(f)} aria-label="Delete FAQ"><Trash2 className="size-4" /></Button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>

        {/* ----------------------------- Announcements -------------------------- */}
        <TabsContent value="announcements" className="mt-4">
          <div className="grid gap-6 xl:grid-cols-12">
            <Panel className="xl:col-span-5" title="Send an announcement" description="Delivered to the in-app notification centre of the chosen audience.">
              <div className="space-y-4">
                <Field>
                  <Label htmlFor="ann-title">Title</Label>
                  <Input id="ann-title" placeholder="e.g. Year-End Jewellery Sale — this Saturday" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} aria-invalid={!!annErr.title} />
                  <FieldError>{annErr.title}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="ann-msg">Message</Label>
                  <Textarea id="ann-msg" rows={4} placeholder="Write the announcement copy…" value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} aria-invalid={!!annErr.message} />
                  <FieldError>{annErr.message}</FieldError>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <Label>Audience</Label>
                    <Select value={annForm.audience} onValueChange={(v) => setAnnForm({ ...annForm, audience: v as Announcement["audience"] })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{(["All Users", "Bidders", "Sellers", "Staff"] as const).map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <Label>Channels</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {["In-app", "Email", "SMS"].map((c) => {
                        const on = annForm.channels.includes(c);
                        return (
                          <button key={c} type="button" onClick={() => setAnnForm({ ...annForm, channels: on ? annForm.channels.filter((x) => x !== c) : [...annForm.channels, c] })} aria-pressed={on} className={cn("rounded-full border px-2.5 py-1 text-[12px] font-medium cursor-pointer", on ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-500 hover:border-gold-300")}>{c}</button>
                        );
                      })}
                    </div>
                    <FieldError>{annErr.channels}</FieldError>
                    <FieldHint>In this prototype only the in-app channel creates notifications.</FieldHint>
                  </Field>
                </div>
                <Button variant="gold" disabled={!canEdit} onClick={() => {
                  const e: Record<string, string> = {};
                  if (annForm.title.trim().length < 5) e.title = "Give the announcement a clear title";
                  if (annForm.message.trim().length < 20) e.message = "Write a message of at least 20 characters";
                  if (annForm.channels.length === 0) e.channels = "Pick at least one channel";
                  setAnnErr(e);
                  if (!Object.keys(e).length) setConfirmSend(true);
                }}><Send className="size-4" /> Review &amp; send</Button>
              </div>
            </Panel>

            <Panel className="xl:col-span-7" padded={false} title="Sent announcements" description="History of platform-wide messages">
              {cms.announcements.length === 0 ? (
                <div className="p-5"><EmptyState compact icon={<Megaphone />} title="No announcements yet" description="Your first announcement will appear here." /></div>
              ) : (
                <ul className="divide-y divide-border/70">
                  {cms.announcements.map((a) => (
                    <li key={a.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13.5px] font-semibold text-ink-900">{a.title}</p>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="gold">{a.audience}</Badge>
                          {a.channels.map((c) => <Badge key={c} variant="outline">{c}</Badge>)}
                        </div>
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-600">{a.message}</p>
                      <p className="mt-2 text-[11.5px] text-ink-400">Sent {formatDateTimeShort(a.sentAt)} by {a.sentBy} · {a.recipients} recipient{a.recipients === 1 ? "" : "s"}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </TabsContent>
      </Tabs>

      {/* ----------------------------- Banner dialog ---------------------------- */}
      <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
        <DialogContent className="max-h-[92dvh] max-w-xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{bannerEdit ? "Edit banner" : "Add a banner"}</DialogTitle>
            <DialogDescription>Banners appear on the homepage hero or featured strip and on category pages.</DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[62dvh] space-y-4 overflow-y-auto scroll-thin">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field><Label htmlFor="bn-title">Title</Label><Input id="bn-title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} aria-invalid={!!bannerErr.title} /><FieldError>{bannerErr.title}</FieldError></Field>
              <Field><Label htmlFor="bn-eyebrow">Eyebrow</Label><Input id="bn-eyebrow" value={bannerForm.eyebrow} onChange={(e) => setBannerForm({ ...bannerForm, eyebrow: e.target.value })} aria-invalid={!!bannerErr.eyebrow} /><FieldError>{bannerErr.eyebrow}</FieldError></Field>
            </div>
            <Field><Label htmlFor="bn-sub">Subtitle</Label><Input id="bn-sub" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} aria-invalid={!!bannerErr.subtitle} /><FieldError>{bannerErr.subtitle}</FieldError></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field><Label htmlFor="bn-cta">CTA label</Label><Input id="bn-cta" value={bannerForm.ctaLabel} onChange={(e) => setBannerForm({ ...bannerForm, ctaLabel: e.target.value })} /></Field>
              <Field><Label htmlFor="bn-href">CTA link</Label><Input id="bn-href" value={bannerForm.ctaHref} onChange={(e) => setBannerForm({ ...bannerForm, ctaHref: e.target.value })} aria-invalid={!!bannerErr.ctaHref} /><FieldError>{bannerErr.ctaHref}</FieldError></Field>
              <Field>
                <Label>Placement</Label>
                <Select value={bannerForm.placement} onValueChange={(v) => setBannerForm({ ...bannerForm, placement: v as CmsBanner["placement"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PLACEMENTS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <Label><ImageIcon className="mr-1 inline size-3.5" /> Banner image</Label>
              <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-lg border border-border bg-paper-50 p-2 scroll-thin sm:grid-cols-8">
                {["/images/hero/hero-main.jpg", ...GALLERY_PATHS].map((src) => (
                  <button key={src} type="button" onClick={() => setBannerForm({ ...bannerForm, image: src })} aria-pressed={bannerForm.image === src} aria-label={`Use ${src.split("/").pop()}`} className={cn("relative aspect-square overflow-hidden rounded border-2 bg-ink-900 cursor-pointer", bannerForm.image === src ? "border-gold-500" : "border-transparent hover:border-gold-300")}>
                    <SmartImage src={src} alt="" />
                    {bannerForm.image === src && <span className="absolute inset-0 flex items-center justify-center bg-ink-950/40"><Check className="size-3 text-gold-300" /></span>}
                  </button>
                ))}
              </div>
            </Field>
            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-paper-50 px-3.5 py-3 text-[13px] text-ink-700">
              <Switch checked={bannerForm.active} onCheckedChange={(v) => setBannerForm({ ...bannerForm, active: v })} aria-label="Banner active" />
              <span><span className="font-semibold text-ink-900">Active</span> — show this banner on the website.</span>
            </label>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBannerOpen(false)}>Cancel</Button>
            <Button variant="gold" onClick={submitBanner}>{bannerEdit ? "Save banner" : "Add banner"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ------------------------------ Page dialog ----------------------------- */}
      <Dialog open={pageOpen} onOpenChange={setPageOpen}>
        <DialogContent className="max-h-[92dvh] max-w-2xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{pageEdit ? `Edit ${pageEdit.title}` : "New static page"}</DialogTitle>
            <DialogDescription>Use blank lines to separate paragraphs. A short first line followed by body text becomes a section heading.</DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[62dvh] space-y-4 overflow-y-auto scroll-thin">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field><Label htmlFor="pg-title">Page title</Label><Input id="pg-title" value={pageForm.title} onChange={(e) => setPageForm({ ...pageForm, title: e.target.value, slug: pageEdit ? pageForm.slug : slugify(e.target.value) })} aria-invalid={!!pageErr.title} /><FieldError>{pageErr.title}</FieldError></Field>
              <Field><Label htmlFor="pg-slug">Slug</Label><Input id="pg-slug" value={pageForm.slug} onChange={(e) => setPageForm({ ...pageForm, slug: slugify(e.target.value) })} aria-invalid={!!pageErr.slug} /><FieldError>{pageErr.slug}</FieldError><FieldHint>Public URL: /p/{pageForm.slug || "slug"}</FieldHint></Field>
            </div>
            <Field><Label htmlFor="pg-excerpt">Excerpt</Label><Input id="pg-excerpt" value={pageForm.excerpt} onChange={(e) => setPageForm({ ...pageForm, excerpt: e.target.value })} aria-invalid={!!pageErr.excerpt} /><FieldError>{pageErr.excerpt}</FieldError></Field>
            <Field>
              <Label htmlFor="pg-body">Body</Label>
              <Textarea id="pg-body" rows={10} value={pageForm.body} onChange={(e) => setPageForm({ ...pageForm, body: e.target.value })} aria-invalid={!!pageErr.body} placeholder={"Heading line\nBody paragraph…\n\nNext section\nMore copy…"} className="font-mono text-[12.5px] leading-relaxed" />
              <FieldError>{pageErr.body}</FieldError>
              <FieldHint>{pageForm.body.trim().length} characters · {pageForm.body.split(/\n\n+/).filter(Boolean).length} blocks</FieldHint>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              {(["draft", "published"] as const).map((s) => (
                <button key={s} type="button" onClick={() => setPageForm({ ...pageForm, status: s })} aria-pressed={pageForm.status === s} className={cn("rounded-md border px-3 py-2.5 text-[13px] font-semibold capitalize cursor-pointer", pageForm.status === s ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-600 hover:border-gold-300")}>
                  {s === "published" ? "Published — live on site" : "Draft — hidden"}
                </button>
              ))}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPageOpen(false)}>Cancel</Button>
            <Button variant="gold" onClick={submitPage}>{pageEdit ? "Save page" : "Create page"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ------------------------------- FAQ dialog ----------------------------- */}
      <Dialog open={faqOpen} onOpenChange={setFaqOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{faqEdit ? "Edit FAQ" : "Add an FAQ"}</DialogTitle>
            <DialogDescription>Published FAQs appear on the homepage, the FAQ page and the how-it-works page.</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <Field><Label htmlFor="fq-q">Question</Label><Input id="fq-q" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} aria-invalid={!!faqErr.question} /><FieldError>{faqErr.question}</FieldError></Field>
            <Field><Label htmlFor="fq-a">Answer</Label><Textarea id="fq-a" rows={4} value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} aria-invalid={!!faqErr.answer} /><FieldError>{faqErr.answer}</FieldError></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label>Category</Label>
                <Select value={faqForm.category} onValueChange={(v) => setFaqForm({ ...faqForm, category: v as Faq["category"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{FAQ_CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <label className="flex items-center gap-2.5 self-end rounded-lg border border-border bg-paper-50 px-3.5 py-2.5 text-[13px] text-ink-700">
                <Switch checked={faqForm.published} onCheckedChange={(v) => setFaqForm({ ...faqForm, published: v })} aria-label="Published" />
                Published
              </label>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFaqOpen(false)}>Cancel</Button>
            <Button variant="gold" onClick={submitFaq}>{faqEdit ? "Save FAQ" : "Add FAQ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------------------------- Confirm dialogs --------------------------- */}
      <Dialog open={confirmSend} onOpenChange={setConfirmSend}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send this announcement?</DialogTitle>
            <DialogDescription>It will be delivered instantly to the {annForm.audience.toLowerCase()} notification centre{annForm.audience === "Staff" ? " (staff see the global notification list)" : ""}.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="rounded-lg border border-border bg-paper-50 p-4">
              <p className="text-[13.5px] font-semibold text-ink-900">{annForm.title || "Untitled announcement"}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-600">{annForm.message || "No message yet."}</p>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmSend(false)} disabled={sending}>Go back</Button>
            <Button variant="gold" onClick={submitAnnouncement} disabled={sending}><Send className="size-4" /> {sending ? "Sending…" : "Send now"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!bannerDelete} onOpenChange={(o) => { if (!o) setBannerDelete(null); }} title={`Delete banner “${bannerDelete?.title}”?`} description="The banner will be removed from the website immediately." confirmLabel="Delete banner" destructive onConfirm={() => { if (bannerDelete) { deleteBanner(bannerDelete.id); toast.success("Banner deleted"); setBannerDelete(null); } }} />
      <ConfirmDialog open={!!pageDelete} onOpenChange={(o) => { if (!o) setPageDelete(null); }} title={`Delete “${pageDelete?.title}”?`} description={pageDelete?.status === "published" ? "This page is live — deleting it will make its URL unavailable immediately." : "The draft page will be permanently removed."} confirmLabel="Delete page" destructive onConfirm={() => { if (pageDelete) { deletePage(pageDelete.id); toast.success("Page deleted"); setPageDelete(null); } }} />
      <ConfirmDialog open={!!faqDelete} onOpenChange={(o) => { if (!o) setFaqDelete(null); }} title="Delete this FAQ?" description={faqDelete?.question} confirmLabel="Delete FAQ" destructive onConfirm={() => { if (faqDelete) { deleteFaq(faqDelete.id); toast.success("FAQ deleted"); setFaqDelete(null); } }} />
    </div>
  );
}
