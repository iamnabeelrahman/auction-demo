"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Clock3, FileClock, MessageSquareText, Plus, RotateCcw, Search, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { GALLERY_PATHS } from "@/components/forms/auction-form";
import { Panel, MetricCard } from "@/components/dashboards/widgets";
import { SmartImage } from "@/components/shared/smart-image";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTimeShort, formatMoney, fromInputDateTime, toInputDateTime, cn } from "@/lib/utils";

const schema = z.object({
  title: z.string().min(6, "Give your lot a descriptive title").max(90),
  categoryId: z.string().min(1, "Choose a category"),
  description: z.string().min(30, "Describe the lot (at least 30 characters)").max(1500),
  condition: z.string().min(2, "Describe the condition"),
  startingPrice: z.coerce.number().min(500, "Minimum ₹500"),
  reservePrice: z.coerce.number().min(0, "Enter 0 for no reserve"),
  desiredStartAt: z.string().min(1, "Choose a preferred sale date"),
  image: z.string().min(1, "Choose a representative image"),
}).refine((d) => d.reservePrice === 0 || d.reservePrice >= d.startingPrice, { message: "Reserve should be at least the starting price", path: ["reservePrice"] });
type ReqForm = z.output<typeof schema>;
type ReqFormInput = z.input<typeof schema>;

const STATUS_ICON = { pending: Clock3, approved: CheckCircle2, rejected: XCircle, changes_requested: RotateCcw } as const;

export default function SellerRequestsPage() {
  const actor = useCurrentActor();
  const sellerId = actor.kind === "seller" ? actor.id : undefined;
  const currency = useCurrency();
  const requests = useAppStore((s) => s.requests);
  const categories = useAppStore((s) => s.categories);
  const submitRequest = useAppStore((s) => s.submitRequest);
  const reviewRequest = useAppStore((s) => s.reviewRequest);
  const convertRequestToAuction = useAppStore((s) => s.convertRequestToAuction);

  const mine = React.useMemo(() => requests.filter((r) => r.sellerId === sellerId).sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt)), [requests, sellerId]);
  const [filter, setFilter] = React.useState<"all" | "pending" | "approved" | "rejected" | "changes_requested">("all");
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);

  const filtered = mine.filter((r) => (filter === "all" || r.status === filter) && (!query.trim() || `${r.title} ${r.ref}`.toLowerCase().includes(query.trim().toLowerCase())));
  const counts = { pending: mine.filter((r) => r.status === "pending").length, approved: mine.filter((r) => r.status === "approved").length, rejected: mine.filter((r) => r.status === "rejected").length, changes_requested: mine.filter((r) => r.status === "changes_requested").length };

  const { register, handleSubmit, control, watch, reset, setValue, formState: { errors, isSubmitting } } = useForm<ReqFormInput, unknown, ReqForm>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", categoryId: "", description: "", condition: "Excellent", startingPrice: 25000, reservePrice: 40000, desiredStartAt: toInputDateTime(new Date(Date.now() + 7 * 86400_000)), image: "" },
  });
  const selectedImage = watch("image");

  const onSubmit = async (v: ReqForm) => {
    await new Promise((r) => setTimeout(r, 450));
    const res = submitRequest({
      title: v.title.trim(), categoryId: v.categoryId, description: v.description.trim(), condition: v.condition,
      startingPrice: v.startingPrice, reservePrice: v.reservePrice, desiredStartAt: new Date(fromInputDateTime(v.desiredStartAt)).toISOString(), image: v.image,
    });
    if (res.ok) {
      toast.success(res.message, { description: "A specialist will review within 2 working days. You can simulate approval from the admin Auction Requests screen." });
      setOpen(false);
      reset();
    } else toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Auction requests"
        title="Request a specialist-reviewed sale"
        description="Submit a lot for review. Once approved by the auction desk it can be converted into a full catalogue listing."
        actions={<Button variant="gold" size="sm" onClick={() => setOpen(true)}><Plus /> New auction request</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Submitted" value={String(mine.length)} icon={FileClock} accent="ink" hint="all time" />
        <MetricCard label="Awaiting review" value={String(counts.pending)} icon={Clock3} accent={counts.pending ? "gold" : "green"} hint="specialist desk" />
        <MetricCard label="Approved" value={String(counts.approved)} icon={CheckCircle2} accent="green" hint="ready to convert" />
        <MetricCard label="Changes requested" value={String(counts.changes_requested + counts.rejected)} icon={RotateCcw} accent={counts.changes_requested + counts.rejected ? "red" : "green"} hint="needs your attention" />
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "pending", "approved", "changes_requested", "rejected"] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={cn("rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer", filter === k ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200")} aria-pressed={filter === k}>
              {k === "all" ? "All" : k === "changes_requested" ? "Changes requested" : k.charAt(0).toUpperCase() + k.slice(1)} <span className={cn("tnum ml-0.5 text-[11px]", filter === k ? "text-gold-300" : "text-ink-400")}>{k === "all" ? mine.length : counts[k]}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search requests…" className="pl-9" aria-label="Search requests" />
          {query && <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-400 hover:text-ink-700 cursor-pointer" aria-label="Clear search"><X className="size-4" /></button>}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<FileClock />} title={mine.length === 0 ? "No requests yet" : "Nothing in this view"} description="Submit a lot for specialist review to get an estimated range and proposed sale date." action={<Button size="sm" variant="gold" onClick={() => setOpen(true)}><Plus /> New auction request</Button>} />
      ) : (
        <div className="space-y-4">
          {filtered.map((r) => {
            const cat = categories.find((c) => c.id === r.categoryId);
            const Icon = STATUS_ICON[r.status];
            return (
              <article key={r.id} className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
                <div className="grid gap-0 sm:grid-cols-[150px_1fr]">
                  <div className="relative hidden h-full min-h-36 bg-ink-900 sm:block"><SmartImage src={r.image} alt={r.title} /></div>
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">{r.ref} · submitted {formatDateTimeShort(r.submittedAt)}</p>
                        <h3 className="mt-1 font-display text-[19px] font-semibold text-ink-900">{r.title}</h3>
                        <p className="mt-0.5 text-[12.5px] text-ink-500">{cat?.name ?? "—"} · {r.condition}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5"><Icon className="size-4 text-ink-500" /><StatusBadge status={r.status} /></span>
                    </div>
                    <p className="mt-3 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-ink-600">{r.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/70 pt-3 text-[12.5px]">
                      <span><span className="text-ink-400">Starting </span><span className="tnum font-semibold text-ink-900">{formatMoney(r.startingPrice, currency)}</span></span>
                      <span><span className="text-ink-400">Reserve </span><span className="tnum font-semibold text-ink-900">{r.reservePrice > 0 ? formatMoney(r.reservePrice, currency) : "None"}</span></span>
                      <span><span className="text-ink-400">Desired start </span><span className="font-medium text-ink-800">{formatDateTimeShort(r.desiredStartAt)}</span></span>
                    </div>
                    {r.reviewNote && (
                      <div className={cn("mt-4 flex items-start gap-2 rounded-md border px-3 py-2.5 text-[12.5px]", r.status === "approved" ? "border-[#bfdfca] bg-[#eef8f1] text-[#17603c]" : r.status === "rejected" ? "border-[#f3c2bd] bg-[#fdf1ef] text-[#a3241c]" : "border-gold-300 bg-gold-50 text-gold-900")}>
                        <MessageSquareText className="mt-0.5 size-3.5 shrink-0" />
                        <span><span className="font-semibold">Auction desk:</span> {r.reviewNote}</span>
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {r.status === "approved" && (
                        <Button
                          size="sm"
                          variant="gold"
                          onClick={() => {
                            const res = convertRequestToAuction(r.id);
                            if (res.ok) toast.success(res.message, { description: "The lot has been created as a scheduled auction." });
                            else toast.error(res.message);
                          }}
                        >
                          <CheckCircle2 className="size-3.5" /> Convert to scheduled auction
                        </Button>
                      )}
                      {r.status === "changes_requested" && (
                        <Button size="sm" variant="outline" onClick={() => { setOpen(true); setValue("title", r.title); setValue("description", r.description); setValue("categoryId", r.categoryId); setValue("condition", r.condition); setValue("startingPrice", r.startingPrice); setValue("reservePrice", r.reservePrice); setValue("image", r.image); }}>
                          <RotateCcw className="size-3.5" /> Revise &amp; resubmit
                        </Button>
                      )}
                      {r.status === "pending" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const res = reviewRequest(r.id, "approved", "Approved for the upcoming curated sale. Our cataloguing team will be in touch to schedule photography.");
                            if (res.ok) toast.success("Request approved (demo action)", { description: "In production only the auction desk can review requests." });
                          }}
                        >
                          Simulate specialist approval
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] max-w-2xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>New auction request</DialogTitle>
            <DialogDescription>Tell our specialists about the lot. We&apos;ll review within two working days and propose a sale date and estimate.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="max-h-[62dvh] space-y-4 overflow-y-auto scroll-thin">
              <Field>
                <Label htmlFor="rq-title">Lot title</Label>
                <Input id="rq-title" placeholder="e.g. Signed Tanjore Painting of Krishna, c. 1920" aria-invalid={!!errors.title} {...register("title")} />
                <FieldError>{errors.title?.message}</FieldError>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label>Category</Label>
                  <Controller control={control} name="categoryId" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-invalid={!!errors.categoryId}><SelectValue placeholder="Choose category" /></SelectTrigger>
                      <SelectContent>
                        {categories.filter((c) => c.status === "active").map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )} />
                  <FieldError>{errors.categoryId?.message}</FieldError>
                </Field>
                <Field>
                  <Label>Condition</Label>
                  <Controller control={control} name="condition" render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Mint — as new", "Excellent", "Very good — minor wear consistent with age", "Good — visible signs of age", "Fair — restoration required"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )} />
                </Field>
              </div>
              <Field>
                <Label htmlFor="rq-desc">Description & provenance</Label>
                <Textarea id="rq-desc" rows={4} placeholder="Materials, dimensions, ownership history, documentation available…" aria-invalid={!!errors.description} {...register("description")} />
                <FieldError>{errors.description?.message}</FieldError>
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field>
                  <Label htmlFor="rq-start">Starting price (₹)</Label>
                  <Input id="rq-start" type="number" min={500} step={500} aria-invalid={!!errors.startingPrice} {...register("startingPrice")} />
                  <FieldError>{errors.startingPrice?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="rq-res">Reserve price (₹)</Label>
                  <Input id="rq-res" type="number" min={0} step={500} aria-invalid={!!errors.reservePrice} {...register("reservePrice")} />
                  <FieldError>{errors.reservePrice?.message}</FieldError>
                  <FieldHint>Enter 0 for no reserve.</FieldHint>
                </Field>
                <Field>
                  <Label htmlFor="rq-date">Preferred sale start</Label>
                  <Input id="rq-date" type="datetime-local" aria-invalid={!!errors.desiredStartAt} {...register("desiredStartAt")} />
                  <FieldError>{errors.desiredStartAt?.message}</FieldError>
                </Field>
              </div>
              <Field>
                <Label>Representative image</Label>
                <div className="grid max-h-40 grid-cols-5 gap-1.5 overflow-y-auto rounded-lg border border-border bg-paper-50 p-2 scroll-thin sm:grid-cols-8">
                  {GALLERY_PATHS.map((src) => (
                    <button key={src} type="button" onClick={() => setValue("image", src, { shouldValidate: true })} aria-pressed={selectedImage === src} aria-label={`Choose ${src.split("/").pop()}`} className={cn("relative aspect-square overflow-hidden rounded border-2 bg-ink-900 cursor-pointer", selectedImage === src ? "border-gold-500 ring-2 ring-gold-500/30" : "border-transparent hover:border-gold-300")}>
                      <SmartImage src={src} alt="" />
                    </button>
                  ))}
                </div>
                <FieldError>{errors.image?.message}</FieldError>
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold" disabled={isSubmitting}>{isSubmitting ? "Submitting…" : "Submit request"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
