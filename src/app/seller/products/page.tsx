"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Archive, Boxes, Check, ImagePlus, MoreHorizontal, PencilLine, Plus, RotateCcw, Search, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { MetricCard, Panel } from "@/components/dashboards/widgets";
import { GALLERY_PATHS } from "@/components/forms/auction-form";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, ConfirmDialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatDate, formatMoney, cn } from "@/lib/utils";
import type { Product } from "@/types";

const schema = z.object({
  title: z.string().min(4, "Enter a product title").max(80),
  categoryId: z.string().min(1, "Choose a category"),
  description: z.string().min(20, "Add a short description").max(1200),
  condition: z.string().min(2, "Describe the condition"),
  estimate: z.coerce.number().min(500, "Estimate must be at least ₹500"),
  status: z.enum(["active", "draft", "archived"]),
  images: z.array(z.string()).min(1, "Choose at least one image"),
});
type Form = z.output<typeof schema>;
type FormInput = z.input<typeof schema>;

export default function SellerProductsPage() {
  const actor = useCurrentActor();
  const sellerId = actor.kind === "seller" ? actor.id : undefined;
  const currency = useCurrency();
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const saveProduct = useAppStore((s) => s.saveProduct);
  const deleteProduct = useAppStore((s) => s.deleteProduct);
  const setProductStatus = useAppStore((s) => s.setProductStatus);

  const mine = React.useMemo(() => products.filter((p) => p.sellerId === sellerId), [products, sellerId]);
  const [filter, setFilter] = React.useState<"all" | Product["status"]>("all");
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [deleting, setDeleting] = React.useState<Product | null>(null);
  const [requesting, setRequesting] = React.useState<Product | null>(null);

  const filtered = mine.filter((p) => (filter === "all" || p.status === filter) && (!query.trim() || `${p.title} ${p.ref}`.toLowerCase().includes(query.trim().toLowerCase())));

  const { register, handleSubmit, control, watch, setValue, reset, formState: { errors, isSubmitting } } = useForm<FormInput, unknown, Form>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", categoryId: "", description: "", condition: "Excellent", estimate: 15000, status: "draft", images: [] },
  });
  const images = watch("images");
  const status = watch("status");

  const openCreate = () => { setEditing(null); reset({ title: "", categoryId: "", description: "", condition: "Excellent", estimate: 15000, status: "draft", images: [] }); setOpen(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    reset({ title: p.title, categoryId: p.categoryId, description: p.description, condition: p.condition, estimate: p.estimate, status: p.status, images: p.images });
    setOpen(true);
  };

  const toggleImage = (src: string) => {
    const next = images.includes(src) ? images.filter((i) => i !== src) : [...images, src].slice(0, 4);
    setValue("images", next, { shouldValidate: true });
  };

  const onSubmit = async (v: Form) => {
    await new Promise((r) => setTimeout(r, 350));
    if (!sellerId) return;
    const res = saveProduct({ ...(editing ? { id: editing.id } : {}), title: v.title.trim(), categoryId: v.categoryId, sellerId, description: v.description.trim(), condition: v.condition, estimate: v.estimate, status: v.status, images: v.images });
    if (res.ok) { toast.success(res.message); setOpen(false); } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalogue"
        title="My products"
        description="Manage the items in your inventory. Products can be sent to the auction desk as a sale request at any time."
        actions={<Button variant="gold" size="sm" onClick={openCreate}><Plus /> Add product</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Total products" value={String(mine.length)} icon={Boxes} accent="gold" hint={`${mine.filter((p) => p.status === "active").length} active in inventory`} />
        <MetricCard label="Drafts" value={String(mine.filter((p) => p.status === "draft").length)} icon={PencilLine} accent="ink" hint="not yet submitted" />
        <MetricCard label="Indicative value" value={formatMoney(mine.reduce((s, p) => s + p.estimate, 0), currency, { compact: true })} icon={Boxes} accent="green" hint="sum of estimates" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5">
          {(["all", "active", "draft", "archived"] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={cn("rounded-md px-3 py-1.5 text-[12.5px] font-medium capitalize cursor-pointer", filter === k ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200")} aria-pressed={filter === k}>
              {k} <span className={cn("tnum ml-0.5 text-[11px]", filter === k ? "text-gold-300" : "text-ink-400")}>{k === "all" ? mine.length : mine.filter((p) => p.status === k).length}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" className="pl-9" aria-label="Search products" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
      </div>

      <Panel padded={false}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={<Boxes />} title="No products in this view" description="Add an item to your inventory to get started." action={<Button size="sm" variant="gold" onClick={openCreate}><Plus /> Add product</Button>} /></div>
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border/70 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
                  <th className="px-5 py-3">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3 text-right">Estimate</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Added</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-border/60 last:border-0 hover:bg-paper-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={p.images[0]} alt="" /></span>
                        <span className="min-w-0">
                          <span className="block max-w-[260px] truncate text-[13px] font-semibold text-ink-900">{p.title}</span>
                          <span className="block text-[11.5px] text-ink-400">{p.ref} · {p.images.length} image{p.images.length === 1 ? "" : "s"}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] text-ink-600">{categories.find((c) => c.id === p.categoryId)?.name ?? "—"}</td>
                    <td className="tnum px-3 py-3 text-right font-semibold text-ink-900">{formatMoney(p.estimate, currency)}</td>
                    <td className="px-3 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-3 py-3 text-[12.5px] text-ink-500">{formatDate(p.createdAt)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setRequesting(p)}><Send className="size-3.5" /> Send to auction</Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="More actions"><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => openEdit(p)}><PencilLine /> Edit product</DropdownMenuItem>
                            {p.status !== "active" && <DropdownMenuItem onClick={() => { setProductStatus(p.id, "active"); toast.success(`${p.title} is now active`); }}><Check /> Mark active</DropdownMenuItem>}
                            {p.status !== "draft" && <DropdownMenuItem onClick={() => { setProductStatus(p.id, "draft"); toast.success(`${p.title} moved to draft`); }}><RotateCcw /> Move to draft</DropdownMenuItem>}
                            {p.status !== "archived" && <DropdownMenuItem onClick={() => { setProductStatus(p.id, "archived"); toast.success(`${p.title} archived`); }}><Archive /> Archive</DropdownMenuItem>}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => setDeleting(p)}><Trash2 /> Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Add / edit product */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] max-w-2xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.ref}` : "Add a product"}</DialogTitle>
            <DialogDescription>Products are items in your inventory. They aren&apos;t visible publicly until submitted and converted to an auction.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="max-h-[62dvh] space-y-4 overflow-y-auto scroll-thin">
              <Field>
                <Label htmlFor="pr-title">Product title</Label>
                <Input id="pr-title" placeholder="e.g. Mughal-style Inlaid Coffee Table" aria-invalid={!!errors.title} {...register("title")} />
                <FieldError>{errors.title?.message}</FieldError>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label>Category</Label>
                  <Controller control={control} name="categoryId" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-invalid={!!errors.categoryId}><SelectValue placeholder="Choose category" /></SelectTrigger>
                      <SelectContent>{categories.filter((c) => c.status === "active").map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  )} />
                  <FieldError>{errors.categoryId?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="pr-est">Indicative estimate (₹)</Label>
                  <Input id="pr-est" type="number" min={500} step={500} aria-invalid={!!errors.estimate} {...register("estimate")} />
                  <FieldError>{errors.estimate?.message}</FieldError>
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="pr-cond">Condition</Label>
                  <Input id="pr-cond" placeholder="Excellent" aria-invalid={!!errors.condition} {...register("condition")} />
                  <FieldError>{errors.condition?.message}</FieldError>
                </Field>
                <Field>
                  <Label>Status</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["draft", "active", "archived"] as const).map((s) => (
                      <button key={s} type="button" onClick={() => setValue("status", s)} aria-pressed={status === s} className={cn("rounded-md border px-2 py-2 text-[12.5px] font-semibold capitalize cursor-pointer", status === s ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-600 hover:border-gold-300")}>{s}</button>
                    ))}
                  </div>
                </Field>
              </div>
              <Field>
                <Label htmlFor="pr-desc">Description</Label>
                <Textarea id="pr-desc" rows={3} aria-invalid={!!errors.description} {...register("description")} />
                <FieldError>{errors.description?.message}</FieldError>
              </Field>
              <Field>
                <Label><ImagePlus className="mr-1 inline size-3.5" /> Images <span className="font-normal text-ink-400">(up to 4)</span></Label>
                {images.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-2">
                    {images.map((src) => (
                      <div key={src} className="relative h-14 w-18 overflow-hidden rounded-md border border-border bg-ink-900">
                        <SmartImage src={src} alt="" />
                        <button type="button" onClick={() => toggleImage(src)} className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-ink-950/80 text-[11px] text-white cursor-pointer" aria-label="Remove image">×</button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid max-h-36 grid-cols-6 gap-1.5 overflow-y-auto rounded-lg border border-border bg-paper-50 p-2 scroll-thin sm:grid-cols-10">
                  {GALLERY_PATHS.map((src) => (
                    <button key={src} type="button" onClick={() => toggleImage(src)} aria-pressed={images.includes(src)} aria-label={`Select ${src.split("/").pop()}`} className={cn("relative aspect-square overflow-hidden rounded border-2 bg-ink-900 cursor-pointer", images.includes(src) ? "border-gold-500" : "border-transparent hover:border-gold-300")}>
                      <SmartImage src={src} alt="" />
                      {images.includes(src) && <span className="absolute inset-0 flex items-center justify-center bg-ink-950/40"><Check className="size-3 text-gold-300" /></span>}
                    </button>
                  ))}
                </div>
                <FieldError>{errors.images?.message}</FieldError>
                <FieldHint>In this prototype you can upload from the sample library; a production build would accept file uploads.</FieldHint>
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold" disabled={isSubmitting}>{isSubmitting ? "Saving…" : editing ? "Save changes" : "Add product"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }} title={`Delete ${deleting?.title}?`} description="The product will be removed from your inventory." confirmLabel="Delete product" destructive onConfirm={() => { if (deleting) { const r = deleteProduct(deleting.id); if (r.ok) toast.success(r.message); else toast.error(r.message); setDeleting(null); } }} />

      {/* Send to auction */}
      <Dialog open={!!requesting} onOpenChange={(o) => { if (!o) setRequesting(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send to the auction desk</DialogTitle>
            <DialogDescription>Create an auction request from this product. Our specialists will review it and propose a sale date.</DialogDescription>
          </DialogHeader>
          {requesting && (
            <>
              <DialogBody className="space-y-3">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-paper-50 p-3">
                  <span className="relative block h-14 w-18 shrink-0 overflow-hidden rounded-md bg-ink-900"><SmartImage src={requesting.images[0]} alt="" /></span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink-900">{requesting.title}</p>
                    <p className="text-[12px] text-ink-500">{requesting.ref} · Estimate {formatMoney(requesting.estimate, currency)}</p>
                  </div>
                </div>
                <p className="text-[12.5px] leading-relaxed text-ink-600">The request will use your indicative estimate as the starting price. You can adjust pricing with the specialist during review.</p>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setRequesting(null)}>Cancel</Button>
                <Button
                  variant="gold"
                  onClick={() => {
                    const r = requesting;
                    const res = submitProductAsRequest(r);
                    if (res.ok) { toast.success(res.message, { description: `Track it under Auction Requests as ${res.id ? res.id.toUpperCase() : ""}.` }); setRequesting(null); } else toast.error(res.message);
                  }}
                >
                  <Send /> Submit request
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );

  function submitProductAsRequest(p: Product) {
    return useAppStore.getState().submitRequest({
      title: p.title, categoryId: p.categoryId, description: p.description, condition: p.condition,
      startingPrice: p.estimate, reservePrice: Math.round(p.estimate * 1.15), desiredStartAt: new Date(Date.now() + 7 * 86400_000).toISOString(), image: p.images[0],
    });
  }
}
