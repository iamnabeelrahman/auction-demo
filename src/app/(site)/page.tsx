"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Banknote, Clock3, Eye, Gavel, ShieldCheck, Truck, Users } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { useCurrency } from "@/hooks/useData";
import { formatMoney, cn } from "@/lib/utils";
import { SmartImage } from "@/components/shared/smart-image";
import { Countdown } from "@/components/shared/countdown";
import { SectionHeading } from "@/components/shared/page-header";
import { AuctionCard, categoryLabel } from "@/components/marketplace/auction-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/misc";
import { toast } from "sonner";
import type { Auction } from "@/types";

// ---------------------------------------------------------------------------
// Home page
// ---------------------------------------------------------------------------
export default function HomePage() {
  const auctions = useAppStore((s) => s.auctions);
  const categories = useAppStore((s) => s.categories);
  const cms = useAppStore((s) => s.cms);
  const actors = useAppStore((s) => s.users.length);
  const currency = useCurrency();
  const sections = [...cms.sections].filter((s) => s.visible).sort((a, b) => a.order - b.order);
  const visible = (name: string) => sections.some((s) => s.name === name);
  const actor = useCurrentActor();

  const live = auctions.filter((a) => a.status === "live").sort((a, b) => +new Date(a.endAt) - +new Date(b.endAt));
  const upcoming = auctions.filter((a) => a.status === "upcoming").sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt));
  const featured = cms.featuredIds.map((id) => auctions.find((a) => a.id === id)).filter((a): a is Auction => Boolean(a) && a!.status === "live");
  const heroBanner = cms.banners.find((b) => b.active && b.placement === "Homepage Hero");
  const strips = cms.banners.filter((b) => b.active && b.placement === "Featured Strip");
  const popular = [...live].sort((a, b) => b.watchers - a.watchers).slice(0, 4);
  const heroLots = (featured.length ? featured : live).slice(0, 3);
  const recent = [...auctions].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).filter((a) => a.status === "live" || a.status === "upcoming").slice(0, 4);
  const featuredCats = categories.filter((c) => c.status === "active" && c.featured);
  const featuredLot = featured[0] ?? live[0];

  return (
    <div className="bg-background">
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                               */}
      {/* ------------------------------------------------------------------ */}
      {visible("Hero") && (
        <section className="relative overflow-hidden bg-ink-950 text-paper-50">
          <div className="absolute inset-0">
            <SmartImage src={heroBanner?.image ?? "/images/hero/hero-main.jpg"} alt="Auction house still life — gavel, pocket watch and pearls" priority imgClassName="object-cover object-center opacity-[0.55]" />
            <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/82 to-ink-950/25" />
            <div className="absolute inset-0 surface-grid opacity-60" />
          </div>

          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pt-16 pb-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pt-20 lg:pb-16">
            <div className="lg:col-span-7">
              <p className="eyebrow flex items-center gap-2.5 text-gold-400">
                <span className="h-px w-8 bg-gold-500/70" /> {heroBanner?.eyebrow ?? "Winter Sale · 14–21 December"}
              </p>
              <h1 className="mt-5 font-display text-[40px] font-semibold leading-[1.06] tracking-tight text-paper-50 sm:text-[56px] lg:text-[64px]">
                {heroBanner?.title ?? "The Winter Jewels Edit"}
                <span className="mt-3 block text-[20px] font-normal italic leading-snug text-gold-200 sm:text-[26px]">
                  {heroBanner?.subtitle ?? "Rare lots, verified and catalogued by specialists."}
                </span>
              </h1>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="gold">
                  <Link href={heroBanner?.ctaHref ?? "/auctions?status=live"}>
                    {heroBanner?.ctaLabel ?? "Explore live auctions"} <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="dark">
                  <Link href="/how-it-works">How bidding works</Link>
                </Button>
              </div>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-6">
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-300">Live lots now</dt>
                  <dd className="tnum mt-1 font-display text-3xl font-semibold text-paper-50">{live.length}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-300">Registered bidders</dt>
                  <dd className="tnum mt-1 font-display text-3xl font-semibold text-paper-50">{actors.toLocaleString("en-IN")}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-300">Collection categories</dt>
                  <dd className="tnum mt-1 font-display text-3xl font-semibold text-paper-50">{categories.filter((c) => c.status === "active").length}</dd>
                </div>
              </dl>
            </div>

            {/* Featured lot panel */}
            {featuredLot && (
              <div className="lg:col-span-5">
                <div className="ml-auto w-full max-w-md overflow-hidden rounded-xl border border-white/12 bg-white/[0.055] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.6)] backdrop-blur-md">
                  <Link href={`/auction/${featuredLot.id}`} className="group relative block aspect-[4/3] overflow-hidden">
                    <SmartImage src={featuredLot.images[0]} alt={featuredLot.title} priority imgClassName="transition-transform duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 to-transparent" />
                    <Badge variant="gold" className="absolute top-3.5 left-3.5 border-transparent bg-gold-500 text-ink-950">Featured lot</Badge>
                    <span className="absolute bottom-3 left-4 font-mono text-[11px] tracking-wider text-paper-100/85">LOT {featuredLot.lotRef}</span>
                  </Link>
                  <div className="p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-300">Closing soon · {categoryLabel(categories, featuredLot.categoryId)}</p>
                    <Link href={`/auction/${featuredLot.id}`} className="mt-2 block font-display text-xl font-semibold leading-snug text-paper-50 transition-colors hover:text-gold-200">
                      {featuredLot.title}
                    </Link>
                    <div className="mt-4 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-300">Current bid · {featuredLot.bidCount} bids</p>
                        <p className="tnum mt-0.5 text-2xl font-bold text-gold-200">{formatMoney(featuredLot.currentBid, currency)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-300">Closes in</p>
                        <Countdown to={featuredLot.endAt} variant="compact" className="mt-0.5 !text-paper-50" />
                      </div>
                    </div>
                    <Button asChild variant="gold" className="mt-4 w-full">
                      <Link href={`/auction/${featuredLot.id}`}><Gavel /> Place a bid</Link>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Trust strip */}
          <div className="relative border-t border-white/10 bg-ink-950/70">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-4 px-4 py-5 text-[12.5px] text-ink-200 sm:grid-cols-4 sm:px-6 lg:px-8">
              {[
                [BadgeCheck, "Specialist cataloguing on every lot"],
                [ShieldCheck, "Escrow-protected settlement"],
                [Truck, "Insured delivery, pan-India"],
                [Users, "Verified bidders & sellers"],
              ].map(([Icon, label]) => (
                <div key={label as string} className="flex items-center gap-2.5">
                  <Icon className="size-[18px] shrink-0 text-gold-400" />
                  <span>{label as string}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Featured strip (banners from CMS)                                  */}
      {/* ------------------------------------------------------------------ */}
      {strips.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            {strips.slice(0, 3).map((b) => (
              <Link
                key={b.id}
                href={b.ctaHref}
                className="group relative flex h-52 flex-col justify-end overflow-hidden rounded-lg bg-ink-900 p-5 text-paper-50 shadow-sm transition-shadow hover:shadow-md sm:h-56"
              >
                <SmartImage src={b.image} alt={b.title} imgClassName="object-cover opacity-65 transition-all duration-700 group-hover:scale-[1.05] group-hover:opacity-75" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-transparent" />
                <div className="relative">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300">{b.eyebrow}</p>
                  <p className="mt-1.5 font-display text-[22px] font-semibold leading-tight">{b.title}</p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-ink-200">
                    {b.ctaLabel} <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Live auctions                                                      */}
      {/* ------------------------------------------------------------------ */}
      {visible("Live Auctions") && (
        <section className="mx-auto max-w-7xl px-4 pt-16 pb-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Closing soon"
            title="Live auctions"
            description="Freshly catalogued lots open for bidding. Every bid is recorded, and each increment is transparent."
            action={
              <Button asChild variant="outline">
                <Link href="/auctions?status=live">View all {live.length} live lots <ArrowRight /></Link>
              </Button>
            }
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {live.slice(0, 8).map((a, i) => (
              <AuctionCard key={a.id} auction={a} priority={i < 4} />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Featured categories                                                */}
      {/* ------------------------------------------------------------------ */}
      {visible("Featured Categories") && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Departments"
            title="Browse by category"
            description="Ten collecting categories, each led by a specialist who reviews condition, provenance and estimates before a lot is published."
            action={<Button asChild variant="outline"><Link href="/categories">All categories <ArrowRight /></Link></Button>}
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featuredCats.slice(0, 4).map((c) => (
              <CategoryTile key={c.id} id={c.id} name={c.name} description={c.description} image={c.image} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {featuredCats.slice(4).map((c) => (
              <CategoryTile key={c.id} id={c.id} name={c.name} description={c.description} image={c.image} compact />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Upcoming auctions                                                  */}
      {/* ------------------------------------------------------------------ */}
      {visible("Upcoming Auctions") && upcoming.length > 0 && (
        <section className="mt-16 border-y border-border bg-paper-100/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="On the calendar"
              title="Upcoming auctions"
              description="Lots scheduled to open this week. Register and verify early so you are ready when bidding opens."
              action={<Button asChild variant="outline"><Link href="/auctions?status=upcoming">See the calendar <ArrowRight /></Link></Button>}
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {upcoming.slice(0, 4).map((a) => (
                <AuctionCard key={a.id} auction={a} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Recently added (editorial layout)                                  */}
      {/* ------------------------------------------------------------------ */}
      {visible("Recently Added") && recent.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="New to the saleroom"
            title="Recently catalogued"
            description="The newest additions to our catalogue, straight from the specialists' desks."
          />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {recent.map((a) => (
              <AuctionCard key={a.id} auction={a} />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Popular auctions                                                   */}
      {/* ------------------------------------------------------------------ */}
      {visible("Popular Auctions") && popular.length > 0 && (
        <section className="mt-16 bg-ink-950 py-16 text-paper-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              dark
              eyebrow="Most watched"
              title="Popular with collectors this week"
              description="The live lots drawing the most attention from verified bidders."
            />
            <ol className="divide-y divide-white/10 border-y border-white/10">
              {popular.map((a, i) => (
                <li key={a.id}>
                  <Link href={`/auction/${a.id}`} className="group grid grid-cols-12 items-center gap-4 py-4 transition-colors hover:bg-white/[0.03] sm:gap-6">
                    <span className="col-span-1 font-display text-2xl font-semibold text-gold-500/80 sm:text-3xl">{String(i + 1).padStart(2, "0")}</span>
                    <span className="relative col-span-3 hidden h-20 overflow-hidden rounded-md sm:block sm:col-span-2 lg:col-span-1 lg:h-16 lg:w-24">
                      <SmartImage src={a.images[0]} alt={a.title} imgClassName="transition-transform duration-500 group-hover:scale-105" />
                    </span>
                    <span className="col-span-11 min-w-0 sm:col-span-6 lg:col-span-7">
                      <span className="block truncate font-display text-[17px] font-medium text-paper-50 transition-colors group-hover:text-gold-200">{a.title}</span>
                      <span className="mt-0.5 block text-[12px] text-ink-300">{categoryLabel(categories, a.categoryId)} · {a.bidCount} bids · {a.watchers} watching</span>
                    </span>
                    <span className="col-span-6 text-left sm:col-span-3 sm:text-right lg:col-span-3">
                      <span className="tnum block text-lg font-semibold text-gold-200">{formatMoney(a.currentBid, currency)}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-300 sm:justify-end">
                        <Clock3 className="size-3.5" /> <Countdown to={a.endAt} variant="compact" className="!text-ink-200" />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* How it works                                                       */}
      {/* ------------------------------------------------------------------ */}
      {visible("How It Works") && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="A simple, transparent process"
            title="How it works"
            description="From registration to settlement, four clear steps. No hidden fees — every charge is shown before you commit."
          />
          <div className="grid gap-6 md:grid-cols-4">
            {[
              { n: "01", t: "Register & verify", d: "Create your account, complete KYC and place a refundable deposit to unlock bidding.", icon: BadgeCheck },
              { n: "02", t: "Explore & watch", d: "Browse catalogues, request condition reports and save lots to your watchlist.", icon: Eye },
              { n: "03", t: "Place your bid", d: "Bid at or above the minimum increment. We notify you the moment you are outbid.", icon: Gavel },
              { n: "04", t: "Win & settle", d: "Pay hammer price plus buyer's premium within 7 days. We arrange insured delivery.", icon: Banknote },
            ].map((s) => (
              <div key={s.n} className="relative border-t-2 border-ink-900 pt-5">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold tracking-[0.2em] text-gold-700">{s.n}</span>
                  <s.icon className="size-5 text-ink-300" />
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold text-ink-900">{s.t}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Trust & security                                                   */}
      {/* ------------------------------------------------------------------ */}
      {visible("Trust & Security") && (
        <section className="border-y border-border bg-paper-100/70">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-5">
              <p className="eyebrow text-gold-700">The Darbar promise</p>
              <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight text-ink-900 sm:text-[36px]">
                Bidding with confidence, by design.
              </h2>
              <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
                Every seller is verified before their first lot is listed. Payments are held in escrow until you confirm
                receipt, and our dispute desk resolves issues within seven working days.
              </p>
              <Button asChild className="mt-6">
                <Link href="/register">Join the saleroom <ArrowRight /></Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                { icon: ShieldCheck, t: "Verified sellers", d: "GSTIN, PAN and provenance checked before a lot is published." },
                { icon: Banknote, t: "Escrow settlement", d: "Funds released to sellers only after delivery is confirmed." },
                { icon: Truck, t: "Insured delivery", d: "Specialist art handlers and tracked logistics across India." },
                { icon: Users, t: "Human support", d: "A specialist on call six days a week, before and after the sale." },
              ].map((f) => (
                <div key={f.t} className="rounded-lg border border-border bg-card p-5 shadow-xs">
                  <div className="flex size-10 items-center justify-center rounded-md border border-gold-200 bg-gold-50 text-gold-700">
                    <f.icon className="size-5" />
                  </div>
                  <h3 className="mt-3.5 font-display text-lg font-semibold text-ink-900">{f.t}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* FAQ teaser                                                         */}
      {/* ------------------------------------------------------------------ */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-4">
          <p className="eyebrow text-gold-700">Questions, answered</p>
          <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight text-ink-900">Before you bid</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Everything you need to know about registration, increments, premiums and settlement.
          </p>
          <Button asChild variant="outline" className="mt-5"><Link href="/faq">All FAQs <ArrowRight /></Link></Button>
        </div>
        <div className="lg:col-span-8">
          <Accordion type="single" collapsible defaultValue="item-0" className="rounded-lg border border-border bg-card px-5 shadow-xs">
            {cms.faqs.filter((f) => f.published).slice(0, 5).map((f, i) => (
              <AccordionItem key={f.id} value={`item-${i}`}>
                <AccordionTrigger>{f.question}</AccordionTrigger>
                <AccordionContent>{f.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Newsletter CTA                                                     */}
      {/* ------------------------------------------------------------------ */}
      {visible("Newsletter") && (
        <NewsletterCta />
      )}

      {/* greeting for signed-in users — tiny touch */}
      {actor.kind !== "guest" && (
        <div className="sr-only">Signed in as {actor.name} ({actor.roleLabel})</div>
      )}
    </div>
  );
}

function CategoryTile({ id, name, description, image, compact }: { id: string; name: string; description: string; image: string; compact?: boolean }) {
  const count = useAppStore((s) => s.auctions.filter((a) => a.categoryId === id && (a.status === "live" || a.status === "upcoming")).length);
  const slug = useAppStore((s) => s.categories.find((c) => c.id === id)?.slug ?? id);
  return (
    <Link
      href={`/auctions?category=${slug}`}
      className={cn(
        "group relative flex flex-col justify-end overflow-hidden rounded-lg bg-ink-900 p-5 text-paper-50 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md",
        compact ? "h-44" : "h-64 md:h-72",
      )}
    >
      <SmartImage src={image} alt={name} imgClassName="object-cover opacity-75 transition-all duration-700 group-hover:scale-[1.05] group-hover:opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-950/92 via-ink-950/35 to-ink-950/10" />
      <div className="relative">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300">{count} lot{count === 1 ? "" : "s"} open</p>
        <h3 className="mt-1 font-display text-[22px] font-semibold leading-tight">{name}</h3>
        {!compact && <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-200">{description}</p>}
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-gold-200">
          Explore <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </p>
      </div>
    </Link>
  );
}

function NewsletterCta() {
  const subscribe = useAppStore((s) => s.subscribeNewsletter);
  const [email, setEmail] = React.useState("");
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-xl bg-ink-900 px-6 py-12 text-paper-50 sm:px-12">
        <div className="absolute inset-0 surface-grid opacity-50" />
        <div className="absolute -top-24 -right-24 size-80 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow text-gold-400">The Catalogue Letter</p>
            <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight sm:text-[34px]">
              Never miss a closing lot.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-200">
              Sale previews, highlights and closing reminders — sent a few days before each auction closes. No spam, ever.
            </p>
          </div>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              const res = subscribe(email);
              if (res.ok) {
                toast.success(res.message);
                setEmail("");
              } else toast.error(res.message);
            }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address for newsletter"
              className="h-12 min-w-0 flex-1 rounded-md border border-white/15 bg-white/[0.07] px-4 text-sm text-paper-50 outline-none placeholder:text-ink-300 focus:border-gold-500"
            />
            <Button type="submit" size="lg" variant="gold">Subscribe</Button>
          </form>
        </div>
      </div>
    </section>
  );
}
