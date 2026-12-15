"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Eye, EyeOff, FolderTree, Gavel, ImageIcon, PencilLine, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel } from "@/components/dashboards/widgets";
import { GALLERY_PATHS } from "@/components/forms/auction-form";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, ConfirmDialog } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/misc";
import { formatMoney, slugify, cn } from "@/lib/utils";
import type { Category } from "@/types";

export default function AdminCategoriesPage() {
  const actor = useCurrentActor();
  const canEdit = hasPermission(actor, "auctions.edit") || hasPermission(actor, "cms.edit");
  const categories = useAppStore((s) => s.categories);
  const auctions = useAppStore((s) => s.auctions);
  const saveCategory = useAppStore((s) => s.saveCategory);
  const deleteCategory = useAppStore((s) => s.deleteCategory);
  const toggleStatus = useAppStore((s) => s.toggleCategoryStatus);
  const currency = useCurrency();

  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [deleting, setDeleting] = React.useState<Category | null>(null);
  const [form, setForm] = React.useState({ name: "", slug: "", description: "", image: "", featured: false });
  const [err, setErr] = React.useState<Record<string, string>>({});

  const statsFor = (c: Category) => {
    const list = auctions.filter((a) => a.categoryId === c.id);
    const live = list.filter((a) => a.status === "live");
    const sold = list.filter((a) => a.status === "ended" && a.outcome === "sold");
    return { total: list.length, live: live.length, sold: sold.length, value: sold.reduce((s, a) => s + (a.winningBid ?? 0), 0) + live.reduce((s, a) => s + (a.currentBid || a.startingPrice), 0) };
  };

  const openCreate = () => { setEditing(null); setForm({ name: "", slug: "", description: "", image: GALLERY_PATHS[0], featured: false }); setErr({}); setOpen(true); };
  const openEdit = (c: Category) => { setEditing(c); setForm({ name: c.name, slug: c.slug, description: c.description, image: c.image, featured: c.featured }); setErr({}); setOpen(true); };

  const submit = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 3) e.name = "Category name must be at least 3 characters";
    if (categories.some((c) => c.name.toLowerCase() === form.name.trim().toLowerCase() && c.id !== editing?.id)) e.name = "A category with this name already exists";
    const slug = slugify(form.slug || form.name);
    if (!slug) e.slug = "Enter a URL slug";
    else if (categories.some((c) => c.slug === slug && c.id !== editing?.id)) e.slug = "This slug is already in use";
    if (form.description.trim().length < 15) e.description = "Add a short description (at least 15 characters)";
    if (!form.image) e.image = "Choose a cover image";
    setErr(e);
    if (Object.keys(e).length) return;
    const res = saveCategory({ ...(editing ? { id: editing.id, status: editing.status } : {}), name: form.name.trim(), slug, description: form.description.trim(), image: form.image, featured: form.featured });
    if (res.ok) { toast.success(res.message); setOpen(false); } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Saleroom"
        title="Categories"
        description="Departments shown on the marketplace. Hidden categories disappear from navigation and filters but keep their lots."
        actions={canEdit ? <Button variant="gold" size="sm" onClick={openCreate}><Plus /> Add category</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Categories" value={String(categories.length)} icon={FolderTree} accent="gold" hint={`${categories.filter((c) => c.status === "active").length} visible`} />
        <MetricCard label="Featured on homepage" value={String(categories.filter((c) => c.featured).length)} icon={Star} accent="ink" hint="shown in the department strip" />
        <MetricCard label="Live lots" value={String(auctions.filter((a) => a.status === "live").length)} icon={Gavel} accent="green" hint="across all categories" />
        <MetricCard label="Tracked value" value={formatMoney(categories.reduce((s, c) => s + statsFor(c).value, 0), currency, { compact: true })} icon={FolderTree} accent="gold" hint="live bids + sold hammer" />
      </div>

      {categories.length === 0 ? (
        <EmptyState icon={<FolderTree />} title="No categories yet" description="Add your first department to start cataloguing." action={<Button onClick={openCreate} size="sm" variant="gold"><Plus /> Add category</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => {
            const st = statsFor(c);
            return (
              <article key={c.id} className={cn("overflow-hidden rounded-lg border bg-card shadow-xs transition-shadow hover:shadow-md", c.status === "hidden" ? "border-dashed border-ink-300" : "border-border")}>
                <div className="relative h-36 bg-ink-900">
                  <SmartImage src={c.image} alt={c.name} imgClassName={c.status === "hidden" ? "grayscale" : ""} />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-ink-950/10 to-transparent" />
                  <div className="absolute top-2.5 left-3 flex gap-1.5">
                    {c.status === "hidden" ? <Badge variant="muted"><EyeOff className="size-3" /> Hidden</Badge> : <Badge variant="success"><Eye className="size-3" /> Visible</Badge>}
                    {c.featured && <Badge variant="gold"><Star className="size-3 fill-current" /> Featured</Badge>}
                  </div>
                  <div className="absolute right-3 bottom-2.5 left-3 flex items-end justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[21px] font-semibold leading-tight text-paper-50 drop-shadow">{c.name}</h3>
                      <p className="font-mono text-[11px] text-paper-100/80">/auctions?category={c.slug}</p>
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-600">{c.description}</p>
                  <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
                    <div className="rounded bg-paper-100 py-1.5"><p className="tnum text-[13px] font-bold text-ink-900">{st.total}</p><p className="text-[10px] text-ink-400">lots</p></div>
                    <div className="rounded bg-paper-100 py-1.5"><p className="tnum text-[13px] font-bold text-[#a3241c]">{st.live}</p><p className="text-[10px] text-ink-400">live</p></div>
                    <div className="rounded bg-paper-100 py-1.5"><p className="tnum text-[13px] font-bold text-ink-900">{st.sold}</p><p className="text-[10px] text-ink-400">sold</p></div>
                    <div className="rounded bg-gold-50 py-1.5"><p className="tnum text-[13px] font-bold text-ink-950">{formatMoney(st.value, currency, { compact: true })}</p><p className="text-[10px] text-ink-400">value</p></div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                    <Link href={`/auctions?category=${c.slug}`} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-gold-800 hover:underline">Browse <ArrowUpRight className="size-3.5" /></Link>
                    <div className="flex items-center gap-1.5">
                      <label className="flex items-center gap-1.5 text-[11.5px] text-ink-500">
                        {c.status === "active" ? "Visible" : "Hidden"}
                        <Switch
                          checked={c.status === "active"}
                          disabled={!canEdit}
                          onCheckedChange={() => { const r = toggleStatus(c.id); if (r.ok) toast.success(r.message); else toast.error(r.message); }}
                          aria-label={`Toggle visibility for ${c.name}`}
                        />
                      </label>
                      <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}><PencilLine className="size-4" /></Button>
                      <Button size="icon-sm" variant="ghost" disabled={!canEdit} onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / edit */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] max-w-xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Add a category"}</DialogTitle>
            <DialogDescription>Departments organise lots across the marketplace, homepage and filters.</DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[62dvh] space-y-4 overflow-y-auto scroll-thin">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="cat-name">Category name</Label>
                <Input id="cat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : slugify(e.target.value) })} aria-invalid={!!err.name} placeholder="e.g. Textiles & Carpets" />
                <FieldError>{err.name}</FieldError>
              </Field>
              <Field>
                <Label htmlFor="cat-slug">URL slug</Label>
                <Input id="cat-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} aria-invalid={!!err.slug} placeholder="textiles-carpets" />
                <FieldError>{err.slug}</FieldError>
                <FieldHint>/auctions?category={form.slug || "slug"}</FieldHint>
              </Field>
            </div>
            <Field>
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea id="cat-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-invalid={!!err.description} placeholder="What the department covers and who leads it…" />
              <FieldError>{err.description}</FieldError>
            </Field>
            <Field>
              <Label><ImageIcon className="mr-1 inline size-3.5" /> Cover image</Label>
              <div className="grid max-h-44 grid-cols-5 gap-1.5 overflow-y-auto rounded-lg border border-border bg-paper-50 p-2 scroll-thin sm:grid-cols-7">
                {GALLERY_PATHS.map((src) => (
                  <button key={src} type="button" onClick={() => setForm({ ...form, image: src })} aria-pressed={form.image === src} aria-label={`Use ${src.split("/").pop()}`} className={cn("relative aspect-square overflow-hidden rounded border-2 bg-ink-900 cursor-pointer", form.image === src ? "border-gold-500" : "border-transparent hover:border-gold-300")}>
                    <SmartImage src={src} alt="" />
                    {form.image === src && <span className="absolute inset-0 flex items-center justify-center bg-ink-950/40"><Check className="size-3.5 text-gold-300" /></span>}
                  </button>
                ))}
              </div>
              <FieldError>{err.image}</FieldError>
            </Field>
            <label className="flex items-center gap-2.5 rounded-lg border border-border bg-paper-50 px-3.5 py-3 text-[13px] text-ink-700">
              <Switch checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} aria-label="Feature on homepage" />
              <span><span className="font-semibold text-ink-900">Feature on homepage</span> — show this department in the Featured Categories strip.</span>
            </label>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="gold" onClick={submit}>{editing ? "Save changes" : "Add category"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => { if (!o) setDeleting(null); }}
        title={`Delete “${deleting?.name}”?`}
        description={deleting && statsFor(deleting).total > 0 ? `${statsFor(deleting).total} lots belong to this category. They will be left without a category and the department will disappear from the marketplace.` : "This category will be removed. This action cannot be undone."}
        confirmLabel="Delete category"
        destructive
        onConfirm={() => { if (deleting) { const r = deleteCategory(deleting.id); if (r.ok) toast.success(r.message); else toast.error(r.message); setDeleting(null); } }}
      />
    </div>
  );
}
