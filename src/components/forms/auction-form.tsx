"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarClock, Check, ImageIcon, IndianRupee, Info } from "lucide-react";
import { toast } from "sonner";
import type { Auction } from "@/types";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea, Label, Field, FieldError, FieldHint } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SmartImage } from "@/components/shared/smart-image";
import { suggestedIncrement } from "@/lib/constants";
import { fromInputDateTime, toInputDateTime, cn, formatMoney } from "@/lib/utils";

// Primary catalogue imagery grouped by department prefix — used for the picker
const GALLERY: { group: string; items: string[] }[] = [
  { group: "Art & Paintings", items: ["art-landscape-monsoon", "art-mewar-miniature", "art-portrait-study", "art-easel-still"] },
  { group: "Jewellery", items: ["jewellery-emerald-ring", "jewellery-kundan-necklace", "jewellery-ring-solitaire", "jewellery-ruby-necklace", "jewellery-pearl-set", "jewellery-pendant", "jewellery-gem"] },
  { group: "Watches", items: ["watch-royal-oak", "watch-chronograph-vintage", "watch-diver-steel", "watch-gold-dress", "watch-pocket"] },
  { group: "Antiques", items: ["antiques-bust", "antiques-urn", "antiques-lamp", "antiques-sword", "antiques-idol", "antiques-teapot"] },
  { group: "Collectibles", items: ["collectibles-pocketwatch", "collectibles-globe", "collectibles-map", "collectibles-stamp", "collectibles-telescope", "collectibles-typewriter"] },
  { group: "Vehicles", items: ["vehicle-classic-coupe", "vehicle-roadster", "vehicle-heritage-sedan", "vehicle-heritage-suv", "vehicle-motorcycle", "vehicle-yacht", "vehicle-plane"] },
  { group: "Real Estate", items: ["estate-apartment", "estate-villa", "estate-farmhouse", "estate-plot"] },
  { group: "Electronics", items: ["electronics-gramophone", "electronics-camera", "electronics-audio", "electronics-projector", "electronics-radio"] },
  { group: "Furniture", items: ["furniture-rug", "furniture-armchair", "furniture-desk", "furniture-piano"] },
  { group: "Industrial", items: ["industrial-lathe", "industrial-loom", "industrial-compressor", "industrial-turbine"] },
];

export const GALLERY_PATHS = GALLERY.flatMap((g) => g.items.map((n) => `/images/auctions/${n}.jpg`));

const schema = z.object({
  title: z.string().min(6, "Title must be at least 6 characters").max(90, "Keep the title under 90 characters"),
  subtitle: z.string().max(120).optional(),
  description: z.string().min(30, "Add a description of at least 30 characters").max(2400),
  categoryId: z.string().min(1, "Select a category"),
  sellerId: z.string().min(1, "Select the consigning seller"),
  auctionType: z.enum(["Standard", "Reserve", "No Reserve"]),
  startingPrice: z.coerce.number().min(500, "Starting price must be at least ₹500"),
  reservePrice: z.coerce.number().min(0),
  minIncrement: z.coerce.number().min(100, "Minimum increment is ₹100"),
  startAt: z.string().min(1, "Choose a start date"),
  endAt: z.string().min(1, "Choose an end date"),
  condition: z.string().min(2, "Describe the condition"),
  period: z.string().optional(),
  location: z.string().min(2, "Enter the lot location"),
  shipping: z.string().min(4, "Describe shipping terms"),
  terms: z.string().min(10, "Add the lot terms"),
  status: z.enum(["draft", "scheduled", "live"]),
  featured: z.boolean(),
  images: z.array(z.string()).min(1, "Select at least one image"),
  tags: z.string().optional(),
}).superRefine((d, ctx) => {
  if (d.auctionType === "Reserve" && d.reservePrice <= 0) {
    ctx.addIssue({ code: "custom", path: ["reservePrice"], message: "A reserve auction needs a reserve price above zero" });
  }
  if (d.auctionType === "No Reserve" && d.reservePrice > 0) {
    ctx.addIssue({ code: "custom", path: ["reservePrice"], message: "No-reserve lots cannot carry a reserve price" });
  }
  if (d.startAt && d.endAt && new Date(d.endAt).getTime() <= new Date(d.startAt).getTime()) {
    ctx.addIssue({ code: "custom", path: ["endAt"], message: "End date must be after the start date" });
  }
});
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

export interface AuctionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  auction?: Auction | null;
  /** Seller dashboard mode: locks sellerId to the current seller, and limits statuses */
  lockSellerId?: string;
  onSaved?: (id: string) => void;
}

export function AuctionFormDialog({ open, onOpenChange, auction, lockSellerId, onSaved }: AuctionFormDialogProps) {
  const categories = useAppStore((s) => s.categories);
  const sellers = useAppStore((s) => s.sellers);
  const saveAuction = useAppStore((s) => s.saveAuction);

  const now = Date.now();
  const defaults: FormIn = React.useMemo(() => {
    if (auction) {
      return {
        title: auction.title, subtitle: auction.subtitle, description: auction.description, categoryId: auction.categoryId,
        sellerId: auction.sellerId, auctionType: auction.auctionType, startingPrice: auction.startingPrice,
        reservePrice: auction.reservePrice, minIncrement: auction.minIncrement,
        startAt: toInputDateTime(auction.startAt), endAt: toInputDateTime(auction.endAt),
        condition: auction.condition, period: auction.period, location: auction.location, shipping: auction.shipping,
        terms: auction.terms, status: auction.status === "draft" ? "draft" : auction.status === "live" ? "live" : "scheduled",
        featured: auction.featured, images: auction.images.slice(0, 3), tags: auction.tags.join(", "),
      };
    }
    return {
      title: "", subtitle: "", description: "", categoryId: "", sellerId: lockSellerId ?? "", auctionType: "Reserve",
      startingPrice: 25000, reservePrice: 40000, minIncrement: 2500,
      startAt: toInputDateTime(new Date(now + 1000 * 60 * 60 * 24)), endAt: toInputDateTime(new Date(now + 1000 * 60 * 60 * 24 * 8)),
      condition: "Very good — minor wear consistent with age", period: "", location: "Mumbai, Maharashtra",
      shipping: "Insured tracked delivery within 5–7 working days of cleared funds",
      terms: "Subject to Darbar Auctions Conditions of Sale. Buyer's premium 12% inclusive of GST. Payment due within 7 days of close.",
      status: "scheduled", featured: false, images: [], tags: "",
    };
  }, [auction, lockSellerId, now]);

  const {
    register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({ resolver: zodResolver(schema), defaultValues: defaults, mode: "onBlur" });

  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    if (open && !wasOpen.current) {
      reset(defaults);
      setGalleryFilter("all");
    }
    wasOpen.current = open;
  }, [open, defaults, reset]);

  const images = (watch("images") ?? []) as string[];
  const startAt = watch("startAt");
  const startingPrice = Number(watch("startingPrice")) || 0;
  const auctionType = watch("auctionType");
  const status = watch("status");
  const featured = !!watch("featured");
  const categoryId = watch("categoryId");
  const galleryRef = React.useRef<HTMLDivElement>(null);
  const [galleryFilter, setGalleryFilter] = React.useState<string>("all");

  const toggleImage = (src: string) => {
    const next = images.includes(src) ? images.filter((i) => i !== src) : [...images, src].slice(0, 4);
    setValue("images", next, { shouldValidate: true, shouldDirty: true });
  };

  const galleryGroups = GALLERY.filter((g) => galleryFilter === "all" || g.group.toLowerCase().includes(galleryFilter) || (categoryId && categoryId.replace("cat-", "") === galleryFilter.split("-")[0]) || g.items.some((n) => n.startsWith(galleryFilter)));

  const onSubmit = async (v: FormOut) => {
    await new Promise((r) => setTimeout(r, 400));
    const startIso = fromInputDateTime(v.startAt);
    const endIso = fromInputDateTime(v.endAt);
    const computedStatus: Auction["status"] = v.status === "live" ? (new Date(startIso).getTime() > Date.now() ? "upcoming" : "live") : v.status === "scheduled" ? (new Date(startIso).getTime() > Date.now() ? "upcoming" : "live") : "draft";
    const payload: Partial<Auction> & { title: string; categoryId: string; sellerId: string } = {
      ...(auction ? { id: auction.id } : {}),
      title: v.title.trim(), subtitle: v.subtitle?.trim() || (v.auctionType === "No Reserve" ? "No reserve · sold to the highest bidder" : "Catalogue lot"),
      description: v.description.trim(), categoryId: v.categoryId, sellerId: v.sellerId, images,
      startingPrice: v.startingPrice, reservePrice: v.auctionType === "No Reserve" ? 0 : v.reservePrice,
      minIncrement: v.minIncrement || suggestedIncrement(v.startingPrice),
      startAt: new Date(startIso).toISOString(), endAt: new Date(endIso).toISOString(),
      status: computedStatus, outcome: null, condition: v.condition.trim(), period: v.period?.trim() || "Contemporary", location: v.location.trim(),
      shipping: v.shipping.trim(), terms: v.terms.trim(), auctionType: v.auctionType, featured: v.featured,
      tags: (v.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6),
    };
    const res = saveAuction(payload);
    if (res.ok) {
      toast.success(res.message, { description: computedStatus === "draft" ? "Saved as draft — publish when ready." : computedStatus === "upcoming" ? "Scheduled — it will open automatically at the start time." : "Published and live on the marketplace." });
      onOpenChange(false);
      if (res.id) onSaved?.(res.id);
    } else {
      toast.error(res.message);
    }
  };

  if (!lockSellerId && sellers.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-3xl overflow-hidden">
        <DialogHeader>
          <DialogTitle>{auction ? `Edit auction · ${auction.lotRef}` : "Create a new auction"}</DialogTitle>
          <DialogDescription>Complete the catalogue entry. Drafts can be saved and published later; scheduled lots open automatically at the start time.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="max-h-[64dvh] space-y-6 overflow-y-auto scroll-thin">
            {/* Section: Lot details */}
            <section>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700">1 · Lot details</p>
              <div className="space-y-4">
                <Field>
                  <Label htmlFor="af-title">Auction title</Label>
                  <Input id="af-title" placeholder="e.g. Emerald and Diamond Cocktail Ring, circa 1965" aria-invalid={!!errors.title} {...register("title")} />
                  <FieldError>{errors.title?.message}</FieldError>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <Label htmlFor="af-subtitle">Catalogue subtitle <span className="font-normal text-ink-400">(optional)</span></Label>
                    <Input id="af-subtitle" placeholder="Jaipur · 32.4 g · hallmarked" {...register("subtitle")} />
                    <FieldError>{errors.subtitle?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label htmlFor="af-cat">Category</Label>
                    <Select value={categoryId} onValueChange={(v) => { setValue("categoryId", v, { shouldValidate: true }); setGalleryFilter("all"); }}>
                      <SelectTrigger aria-invalid={!!errors.categoryId}><SelectValue placeholder="Select category" /></SelectTrigger>
                      <SelectContent>
                        {categories.filter((c) => c.status === "active").map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.categoryId?.message}</FieldError>
                  </Field>
                </div>
                <Field>
                  <Label htmlFor="af-desc">Description</Label>
                  <Textarea id="af-desc" rows={4} placeholder="Describe the lot, its history, materials and points of interest…" aria-invalid={!!errors.description} {...register("description")} />
                  <FieldError>{errors.description?.message}</FieldError>
                </Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <Label htmlFor="af-cond">Condition</Label>
                    <Select value={watch("condition") || ""} onValueChange={(v) => setValue("condition", v, { shouldValidate: true })}>
                      <SelectTrigger><SelectValue placeholder="Condition" /></SelectTrigger>
                      <SelectContent>
                        {["Mint — as new", "Excellent", "Very good — minor wear consistent with age", "Good — visible signs of age", "Fair — restoration required"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.condition?.message}</FieldError>
                  </Field>
                  <Field>
                    <Label htmlFor="af-period">Period / year</Label>
                    <Input id="af-period" placeholder="c. 1890" {...register("period")} />
                  </Field>
                  <Field>
                    <Label htmlFor="af-loc">Location</Label>
                    <Input id="af-loc" placeholder="Mumbai, Maharashtra" {...register("location")} />
                    <FieldError>{errors.location?.message}</FieldError>
                  </Field>
                </div>
              </div>
            </section>

            {/* Section: Images */}
            <section>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700">2 · Photography <span className="normal-case tracking-normal text-ink-400">(1–4 images)</span></p>
              <Field>
                <div className="mb-3 rounded-lg border border-dashed border-border bg-paper-50 px-4 py-3">
                  <button type="button" onClick={() => { galleryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); galleryRef.current?.focus(); }} className="flex w-full items-center gap-2 text-left text-[13px] font-medium text-ink-700 cursor-pointer">
                    <ImageIcon className="size-4 text-gold-700" /> Pick from the catalogue library
                    <span className="ml-auto text-[12px] font-normal text-ink-400">{images.length}/4 selected</span>
                  </button>
                  {images.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {images.map((src, i) => (
                        <div key={src} className="relative h-16 w-20 overflow-hidden rounded-md border border-border bg-ink-900">
                          <SmartImage src={src} alt={`Selected image ${i + 1}`} />
                          {i === 0 && <span className="absolute bottom-0 left-0 bg-gold-500 px-1.5 py-0.5 text-[9px] font-bold uppercase text-ink-950">Cover</span>}
                          <button type="button" onClick={() => toggleImage(src)} className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-ink-950/80 text-white cursor-pointer" aria-label="Remove image">
                            <span aria-hidden>×</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <FieldError>{errors.images?.message}</FieldError>
                <FieldHint>Tip: the first selected image becomes the cover shown on cards.</FieldHint>
              </Field>

              <div ref={galleryRef} tabIndex={-1} className="mt-3 rounded-lg border border-border bg-card p-3 outline-none focus:ring-2 focus:ring-gold-500/30">
                <div className="mb-2 flex flex-wrap gap-1">
                  {["all", "art", "jewellery", "watch", "antiques", "collectibles", "vehicle", "estate", "electronics", "furniture", "industrial"].map((f) => (
                    <button key={f} type="button" onClick={() => setGalleryFilter(f)} className={cn("rounded-full border px-2.5 py-1 text-[11.5px] font-medium capitalize cursor-pointer", galleryFilter === f ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-500 hover:border-gold-300")}>
                      {f === "all" ? "All images" : f === "watch" ? "Watches" : f === "vehicle" ? "Vehicles" : f === "estate" ? "Real Estate" : f}
                    </button>
                  ))}
                </div>
                <div className="max-h-56 space-y-3 overflow-y-auto pr-1 scroll-thin">
                  {galleryGroups.map((g) => (
                    <div key={g.group}>
                      <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-400">{g.group}</p>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                        {g.items.map((name) => {
                          const src = `/images/auctions/${name}.jpg`;
                          const selected = images.includes(src);
                          return (
                            <button key={name} type="button" onClick={() => toggleImage(src)} className={cn("relative aspect-square overflow-hidden rounded-md border-2 bg-ink-900 transition-all cursor-pointer", selected ? "border-gold-500 ring-2 ring-gold-500/30" : "border-transparent hover:border-gold-300")} aria-pressed={selected} aria-label={`Select ${name.replace(/-/g, " ")}`}>
                              <SmartImage src={src} alt="" />
                              {selected && (
                                <span className="absolute inset-0 flex items-center justify-center bg-ink-950/45">
                                  <span className="flex size-5 items-center justify-center rounded-full bg-gold-500 text-ink-950"><Check className="size-3" /></span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Section: Pricing */}
            <section>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700">3 · Pricing & format</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field>
                  <Label>Auction type</Label>
                  <Select value={auctionType} onValueChange={(v) => setValue("auctionType", v as FormIn["auctionType"], { shouldValidate: true })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Standard">Standard</SelectItem>
                      <SelectItem value="Reserve">Reserve</SelectItem>
                      <SelectItem value="No Reserve">No Reserve</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="af-start">Starting price (₹)</Label>
                  <Input id="af-start" type="number" inputMode="numeric" min={500} step={500} aria-invalid={!!errors.startingPrice} {...register("startingPrice")} />
                  <FieldError>{errors.startingPrice?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="af-reserve">Reserve price (₹)</Label>
                  <Input id="af-reserve" type="number" inputMode="numeric" min={0} step={500} disabled={auctionType === "No Reserve"} aria-invalid={!!errors.reservePrice} {...register("reservePrice")} />
                  <FieldError>{errors.reservePrice?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="af-inc">Min. increment (₹)</Label>
                  <Input id="af-inc" type="number" inputMode="numeric" min={100} step={100} aria-invalid={!!errors.minIncrement} {...register("minIncrement")} />
                  <FieldError>{errors.minIncrement?.message}</FieldError>
                </Field>
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-md bg-paper-100 px-3 py-2.5 text-[12px] leading-relaxed text-ink-600">
                <Info className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
                <span>
                  Suggested increment at this starting price is {formatMoney(suggestedIncrement(startingPrice), "INR")}.{" "}
                  {auctionType === "Reserve" && Number(watch("reservePrice")) > startingPrice && <>Reserve must be met for a sale — {Math.round((Number(watch("reservePrice")) / Math.max(1, startingPrice) - 1) * 100)}% above the opening bid.</>}
                  {auctionType === "No Reserve" && "The lot will sell to the highest bidder whatever the price."}
                </span>
              </div>
            </section>

            {/* Section: Schedule */}
            <section>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700">4 · Schedule & status</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="af-startat"><CalendarClock className="mr-1 inline size-3.5" /> Start date & time</Label>
                  <Input id="af-startat" type="datetime-local" aria-invalid={!!errors.startAt} {...register("startAt")} />
                  <FieldError>{errors.startAt?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="af-endat"><CalendarClock className="mr-1 inline size-3.5" /> End date & time</Label>
                  <Input id="af-endat" type="datetime-local" aria-invalid={!!errors.endAt} {...register("endAt")} />
                  <FieldError>{errors.endAt?.message}</FieldError>
                </Field>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field>
                  <Label>Publish as</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {([["draft", "Draft"], ["scheduled", "Scheduled"], ["live", "Live / publish"]] as const).map(([v, l]) => (
                      <button key={v} type="button" onClick={() => setValue("status", v)} aria-pressed={status === v} className={cn("rounded-md border px-2 py-2 text-[12.5px] font-semibold transition-colors cursor-pointer", status === v ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border bg-white text-ink-600 hover:border-gold-300")}>
                        {l}
                      </button>
                    ))}
                  </div>
                  <FieldHint>{status === "draft" ? "Saved privately; not visible to bidders." : status === "scheduled" || new Date(fromInputDateTime(startAt || "")).getTime() > Date.now() ? "Will appear as Upcoming and open automatically at the start time." : "Will appear in Live Auctions immediately."}</FieldHint>
                </Field>
                {lockSellerId ? (
                  <Field>
                    <Label>Featured on homepage</Label>
                    <label className="mt-1 flex items-center gap-2 text-[13px] text-ink-700">
                      <input type="checkbox" checked={featured} onChange={(e) => setValue("featured", e.target.checked)} className="size-4 accent-[#bd9142]" />
                      Request featured placement (subject to specialist approval)
                    </label>
                  </Field>
                ) : (
                  <Field>
                    <Label>Consigning seller</Label>
                    <Select value={watch("sellerId") || ""} onValueChange={(v) => setValue("sellerId", v, { shouldValidate: true })}>
                      <SelectTrigger aria-invalid={!!errors.sellerId}><SelectValue placeholder="Select seller" /></SelectTrigger>
                      <SelectContent>
                        {sellers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {s.city}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FieldError>{errors.sellerId?.message}</FieldError>
                  </Field>
                )}
              </div>
            </section>

            {/* Section: Terms */}
            <section>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700">5 · Terms & tags</p>
              <div className="space-y-4">
                <Field>
                  <Label htmlFor="af-ship">Shipping & collection</Label>
                  <Input id="af-ship" aria-invalid={!!errors.shipping} {...register("shipping")} />
                  <FieldError>{errors.shipping?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="af-terms">Lot terms</Label>
                  <Textarea id="af-terms" rows={3} aria-invalid={!!errors.terms} {...register("terms")} />
                  <FieldError>{errors.terms?.message}</FieldError>
                </Field>
                <Field>
                  <Label htmlFor="af-tags">Tags <span className="font-normal text-ink-400">(comma separated)</span></Label>
                  <Input id="af-tags" placeholder="Silver, Hallmarked, Estate" {...register("tags")} />
                </Field>
              </div>
            </section>
          </DialogBody>
          <DialogFooter className="border-t border-border/70 bg-paper-50/70">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="gold" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : auction ? "Save changes" : status === "draft" ? "Save draft" : status === "scheduled" ? "Schedule auction" : "Publish auction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
