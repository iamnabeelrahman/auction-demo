"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft, ChevronRight, Clock3, Eye, Heart, MapPin, ScrollText, Share2, ShieldCheck, Truck, User as UserIcon, Gavel,
} from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { formatDate, formatDateTimeShort, formatMoney, formatNumber, cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { AuctionCard, useCategoryLabel } from "@/components/marketplace/auction-card";
import { BidHistoryTable, BidPanel } from "@/components/auction/bid-panel";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/misc";
import type { Auction } from "@/types";

export default function AuctionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const auction = useAppStore((s) => s.auctions.find((a) => a.id === id));
  const auctions = useAppStore((s) => s.auctions);
  const currency = useCurrency();
  const categoryName = useCategoryLabel(auction?.categoryId);
  const catSlug = useAppStore((s) => (auction ? s.categories.find((c) => c.id === auction.categoryId)?.slug ?? "" : ""));
  const router = useRouter();

  const [activeImage, setActiveImage] = React.useState(0);
  React.useEffect(() => {
    setActiveImage(0);
  }, [id]);

  const [zoom, setZoom] = React.useState(false);

  if (!auction) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <Gavel className="size-10 text-ink-300" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink-900">This lot could not be found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The auction may have been removed, or the link is incorrect. Browse the current catalogue instead.
        </p>
        <div className="mt-6 flex gap-2">
          <Button asChild><Link href="/auctions">Browse auctions</Link></Button>
          <Button asChild variant="outline"><Link href="/">Back to home</Link></Button>
        </div>
      </div>
    );
  }

  const related = auctions
    .filter((a) => a.id !== auction.id && (a.categoryId === auction.categoryId || a.sellerId === auction.sellerId) && (a.status === "live" || a.status === "upcoming"))
    .sort((a, b) => Number(b.categoryId === auction.categoryId) - Number(a.categoryId === auction.categoryId))
    .slice(0, 4);

  const images = auction.images;
  const isLive = auction.status === "live";
  const isUpcoming = auction.status === "upcoming";
  const isEnded = auction.status === "ended";

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: auction.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Lot link copied to clipboard");
      }
    } catch {
      toast("Sharing was cancelled");
    }
  };

  const nextImage = () => setActiveImage((i) => (i + 1) % images.length);
  const prevImage = () => setActiveImage((i) => (i - 1 + images.length) % images.length);

  return (
    <div className="bg-background">
      {/* Breadcrumb bar */}
      <div className="border-b border-border bg-paper-100/70">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <nav className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-400" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-ink-800">Home</Link>
            <span>/</span>
            <Link href="/auctions" className="hover:text-ink-800">Auctions</Link>
            <span>/</span>
            <Link href={`/auctions?category=${catSlug}`} className="hover:text-ink-800">{categoryName}</Link>
            <span>/</span>
            <span className="font-medium text-ink-700">{auction.lotRef}</span>
          </nav>
          <div className="flex items-center gap-3 text-[12px] text-ink-500">
            <span className="inline-flex items-center gap-1"><Eye className="size-3.5" /> {formatNumber(auction.views)} views</span>
            <span className="inline-flex items-center gap-1"><Heart className="size-3.5" /> {auction.watchers} watching</span>
            <button onClick={share} className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-ink-700 transition-colors hover:bg-paper-200 cursor-pointer">
              <Share2 className="size-3.5" /> Share
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* ------------------------------------------------------------ */}
          {/* Gallery column                                               */}
          {/* ------------------------------------------------------------ */}
          <div className="lg:col-span-7">
            <div className="group relative overflow-hidden rounded-xl border border-border bg-ink-950 shadow-sm">
              <div className="relative aspect-[4/3]">
                <button type="button" onClick={() => setZoom(true)} className="block h-full w-full cursor-zoom-in" aria-label="Enlarge image">
                  <SmartImage src={images[activeImage] ?? images[0]} alt={`${auction.title} — view ${activeImage + 1}`} priority imgClassName="object-cover" />
                </button>

                <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2">
                  <StatusBadge status={auction.status} pulse className="border-transparent bg-ink-950/70 text-paper-50 backdrop-blur-sm" />
                  {isEnded && auction.outcome === "sold" && <Badge className="border-transparent bg-gold-500 text-ink-950">Sold</Badge>}
                </div>
                <span className="pointer-events-none absolute top-3.5 right-3.5 rounded-sm bg-ink-950/60 px-2 py-1 font-mono text-[11px] tracking-wider text-paper-100/90 backdrop-blur-sm">
                  {activeImage + 1} / {images.length}
                </span>

                {images.length > 1 && (
                  <>
                    <button onClick={prevImage} className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-ink-950/50 text-paper-50 opacity-100 backdrop-blur-md transition-all hover:bg-ink-950/80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer" aria-label="Previous image">
                      <ChevronLeft className="size-5" />
                    </button>
                    <button onClick={nextImage} className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-ink-950/50 text-paper-50 opacity-100 backdrop-blur-md transition-all hover:bg-ink-950/80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer" aria-label="Next image">
                      <ChevronRight className="size-5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {images.map((img, i) => (
                  <button
                    key={img + i}
                    onClick={() => setActiveImage(i)}
                    className={cn(
                      "relative aspect-[4/3] overflow-hidden rounded-md border-2 bg-ink-900 transition-all cursor-pointer",
                      i === activeImage ? "border-gold-500 ring-2 ring-gold-500/25" : "border-transparent opacity-75 hover:opacity-100",
                    )}
                    aria-label={`Show image ${i + 1}`}
                    aria-current={i === activeImage}
                  >
                    <SmartImage src={img} alt="" />
                  </button>
                ))}
              </div>
            )}

            {/* Title block (mobile + desktop) */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="gold">Lot {auction.lotRef}</Badge>
                <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-400">{categoryName}</span>
                {auction.featured && <Badge variant="default">Featured</Badge>}
              </div>
              <h1 className="mt-3 font-display text-[28px] font-semibold leading-[1.15] tracking-tight text-ink-950 sm:text-[36px]">
                {auction.title}
              </h1>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{auction.subtitle}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12.5px] text-ink-500">
                <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" /> {auction.location}</span>
                <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" /> {isEnded ? `Closed ${formatDateTimeShort(auction.endAt)}` : isUpcoming ? `Opens ${formatDateTimeShort(auction.startAt)}` : `Closes ${formatDateTimeShort(auction.endAt)}`}</span>
                <span className="inline-flex items-center gap-1.5"><Gavel className="size-3.5" /> {auction.bidCount} bid{auction.bidCount === 1 ? "" : "s"}</span>
              </div>
            </div>

            {/* Description */}
            <section className="mt-8">
              <h2 className="font-display text-[22px] font-semibold text-ink-900">About this lot</h2>
              <p className="mt-3 text-[15px] leading-[1.8] text-ink-700">{auction.description}</p>
              {auction.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {auction.tags.map((t) => (
                    <Link key={t} href={`/auctions?q=${encodeURIComponent(t)}`} className="rounded-full border border-border bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink-600 transition-colors hover:border-gold-400 hover:text-gold-800">
                      {t}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Details grid */}
            <section className="mt-9">
              <h2 className="font-display text-[22px] font-semibold text-ink-900">Catalogue details</h2>
              <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
                <dl className="divide-y divide-border/70">
                  {auction.specs.map((s) => (
                    <div key={s.label} className="grid grid-cols-1 gap-1 px-5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
                      <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-400 sm:pt-0.5">{s.label}</dt>
                      <dd className="text-[14px] leading-relaxed text-ink-800">{s.value}</dd>
                    </div>
                  ))}
                  <div className="grid grid-cols-1 gap-1 px-5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
                    <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-400 sm:pt-0.5">Provenance</dt>
                    <dd className="text-[14px] leading-relaxed text-ink-800">{auction.provenance}</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Bid history */}
            <section className="mt-9" id="bid-history">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-[22px] font-semibold text-ink-900">Bid history</h2>
                  <p className="mt-1 text-[13px] text-ink-500">Every bid is recorded with its timestamp. Bidder names are partially masked for privacy.</p>
                </div>
                {auction.bidCount > 0 && <Badge variant="outline">{auction.bidCount} bids</Badge>}
              </div>
              <BidHistoryTable auctionId={auction.id} />
            </section>

            {/* Terms & shipping */}
            <section className="mt-9">
              <h2 className="font-display text-[22px] font-semibold text-ink-900">Terms, payment &amp; delivery</h2>
              <div className="mt-3 rounded-lg border border-border bg-card px-5">
                <Accordion type="single" collapsible defaultValue="terms">
                  <AccordionItem value="terms">
                    <AccordionTrigger><span className="inline-flex items-center gap-2"><ScrollText className="size-4 text-gold-700" /> Auction terms</span></AccordionTrigger>
                    <AccordionContent>{auction.terms}</AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="shipping">
                    <AccordionTrigger><span className="inline-flex items-center gap-2"><Truck className="size-4 text-gold-700" /> Shipping &amp; collection</span></AccordionTrigger>
                    <AccordionContent>{auction.shipping}</AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="payment">
                    <AccordionTrigger><span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-gold-700" /> Payment &amp; buyer&apos;s premium</span></AccordionTrigger>
                    <AccordionContent>
                      Payment is due within 7 days of the auction closing. A buyer&apos;s premium of 12% (inclusive of GST) is added to the hammer price.
                      Pay by UPI, card, net banking or NEFT from the checkout page in your dashboard. Funds are held in escrow until delivery is confirmed.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </section>
          </div>

          {/* ------------------------------------------------------------ */}
          {/* Sticky bid column                                            */}
          {/* ------------------------------------------------------------ */}
          <aside className="lg:col-span-5">
            <div className="sticky top-[128px] space-y-4">
              <BidPanel auctionId={auction.id} />

              {/* Meta card */}
              <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-[13px]">
                  <div>
                    <dt className="label-caps">Starting price</dt>
                    <dd className="tnum mt-1 font-semibold text-ink-900">{formatMoney(auction.startingPrice, currency)}</dd>
                  </div>
                  <div>
                    <dt className="label-caps">Bid increment</dt>
                    <dd className="tnum mt-1 font-semibold text-ink-900">{formatMoney(auction.minIncrement, currency)}</dd>
                  </div>
                  <div>
                    <dt className="label-caps">Auction opens</dt>
                    <dd className="mt-1 font-medium text-ink-900">{formatDate(auction.startAt, { withTime: true })}</dd>
                  </div>
                  <div>
                    <dt className="label-caps">Auction closes</dt>
                    <dd className="mt-1 font-medium text-ink-900">{formatDate(auction.endAt, { withTime: true })}</dd>
                  </div>
                  <div>
                    <dt className="label-caps">Auction type</dt>
                    <dd className="mt-1 font-medium text-ink-900">{auction.auctionType === "No Reserve" ? "No reserve — sold to highest bidder" : "Reserve — subject to reserve price"}</dd>
                  </div>
                  <div>
                    <dt className="label-caps">Reference</dt>
                    <dd className="mt-1 font-mono text-[12.5px] font-medium text-ink-900">{auction.lotRef}</dd>
                  </div>
                </dl>
                {(isLive || isUpcoming) && (
                  <div className="mt-5 border-t border-border pt-4">
                    <p className="label-caps mb-2">{isLive ? "Closes in" : "Opens in"}</p>
                    <Countdown to={isLive ? auction.endAt : auction.startAt} variant="boxes" />
                  </div>
                )}
              </div>

              {/* Concierge */}
              <div className="flex items-start gap-3 rounded-xl border border-border bg-paper-50 p-4 text-[12.5px] text-ink-600">
                <UserIcon className="mt-0.5 size-4 shrink-0 text-gold-700" />
                <p>
                  Questions on condition or provenance? Write to{" "}
                  <a href="mailto:concierge@darbarauctions.in" className="font-medium text-gold-800 underline underline-offset-2">concierge@darbarauctions.in</a>{" "}
                  quoting lot {auction.lotRef} and a specialist will respond within two working days.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-16">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow text-gold-700">You may also like</p>
                <h2 className="mt-1.5 font-display text-[26px] font-semibold text-ink-900 sm:text-[30px]">Related lots</h2>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href={catSlug ? `/auctions?category=${catSlug}` : "/auctions"}>More in {categoryName} <ChevronRight /></Link>
              </Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((a: Auction) => (
                <AuctionCard key={a.id} auction={a} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Lightbox */}
      {zoom && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink-950/92 p-4 backdrop-blur-sm animate-[fade-in_0.2s_ease]" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={() => setZoom(false)}>
          <button onClick={() => setZoom(false)} className="absolute top-5 right-5 rounded-full border border-white/20 p-2 text-paper-50 transition-colors hover:bg-white/10 cursor-pointer" aria-label="Close viewer">
            <span className="block text-sm font-semibold leading-none">✕</span>
          </button>
          <div className="relative w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-ink-950">
              <SmartImage src={images[activeImage] ?? images[0]} alt={auction.title} />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <Button variant="dark" size="sm" onClick={prevImage}><ChevronLeft /> Previous</Button>
              <span className="text-[13px] text-paper-200">{activeImage + 1} of {images.length} · {auction.lotRef}</span>
              <Button variant="dark" size="sm" onClick={nextImage}>Next <ChevronRight /></Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
