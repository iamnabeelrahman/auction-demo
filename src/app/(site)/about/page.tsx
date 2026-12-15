"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, HeartHandshake, Landmark, Scale, ShieldCheck, Sparkles } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { SmartImage } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/constants";

export default function AboutPage() {
  const page = useAppStore((s) => s.cms.pages.find((p) => p.slug === "about-us"));
  const auctions = useAppStore((s) => s.auctions.length);
  const users = useAppStore((s) => s.users.length);
  const sellers = useAppStore((s) => s.sellers.filter((x) => x.verification === "verified").length);
  const categories = useAppStore((s) => s.categories.filter((c) => c.status === "active").length);

  return (
    <div className="bg-background">
      <div className="relative overflow-hidden bg-ink-950 text-paper-50">
        <SmartImage src="/images/auctions/art-mewar-miniature.jpg" alt="" imgClassName="object-cover opacity-25" priority />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/40" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="eyebrow text-gold-400">The House</p>
          <h1 className="mt-3 max-w-2xl font-display text-[36px] font-semibold leading-tight tracking-tight sm:text-[48px]">
            A modern Indian auction house for considered collecting.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-200">
            Founded in Mumbai in 2023 by collectors, auctioneers and technologists — built on cataloguing, transparency and trust.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-4 border-b border-border pb-12 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [String(auctions), "Catalogue lots across live, upcoming and past sales"],
            [String(users), "Registered bidders across 20+ cities"],
            [String(sellers), "Verified sellers and galleries"],
            [String(categories), "Collecting categories"],
          ].map(([v, l]) => (
            <div key={l}>
              <p className="tnum font-display text-5xl font-semibold text-ink-950">{v}<span className="text-gold-500">.</span></p>
              <p className="mt-2 max-w-[220px] text-[13px] leading-relaxed text-muted-foreground">{l}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow text-gold-700">Our story</p>
            <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight text-ink-900">Built by collectors, for collectors</h2>
            <div className="mt-4 space-y-4 text-[15px] leading-[1.85] text-ink-700">
              {(page?.body ?? "Darbar Auctions is a modern auction house for considered collecting.").split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: BadgeCheck, t: "Specialist cataloguing", d: "Every lot is reviewed by a department specialist before publication." },
                { icon: ShieldCheck, t: "Transparent bidding", d: "Published increments, recorded bids and buyer's premium shown upfront." },
                { icon: Scale, t: "Fair settlement", d: "Escrow-protected payments and a dispute desk with 7-day resolution targets." },
                { icon: Sparkles, t: "Curated sales", d: "Considered sales across ten categories, not endless listings." },
              ].map((f) => (
                <div key={f.t} className="rounded-xl border border-border bg-card p-5 shadow-xs">
                  <f.icon className="size-5 text-gold-700" />
                  <p className="mt-3 font-display text-[17px] font-semibold text-ink-900">{f.t}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-6 rounded-xl border border-border bg-paper-100/70 p-8 sm:grid-cols-3 lg:p-10">
          {[
            { icon: Landmark, t: "Mumbai", d: "The Arcade, 12 Kalaghoda Lane, Fort — viewings by appointment." },
            { icon: Building2, t: "Jaipur & Delhi desks", d: "Consignment desks for jewellery, miniatures and estate collections." },
            { icon: HeartHandshake, t: "Consignment service", d: "Valuation, cataloguing, photography and settlement — end to end." },
          ].map((f) => (
            <div key={f.t}>
              <f.icon className="size-5 text-gold-700" />
              <p className="mt-3 font-display text-xl font-semibold text-ink-900">{f.t}</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-xl bg-ink-950 px-8 py-10 text-paper-50 sm:flex-row sm:items-center">
          <div>
            <p className="eyebrow text-gold-400">Consign with us</p>
            <h2 className="mt-2 font-display text-[28px] font-semibold leading-tight">Have a collection to bring to market?</h2>
            <p className="mt-2 max-w-lg text-sm text-ink-300">Our specialists respond within two working days with an estimated range and proposed sale.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button asChild variant="gold" size="lg"><Link href="/contact">Contact the desk <ArrowRight /></Link></Button>
            <Button asChild variant="dark" size="lg"><Link href="/register">Register to bid</Link></Button>
          </div>
        </div>

        <p className="mt-8 text-center text-[12px] text-ink-400">{SITE.address} · GSTIN {SITE.gstin}</p>
      </div>
    </div>
  );
}
