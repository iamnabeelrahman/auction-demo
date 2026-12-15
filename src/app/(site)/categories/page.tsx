"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useCurrency } from "@/hooks/useData";
import { SmartImage } from "@/components/shared/smart-image";
import { SectionHeading } from "@/components/shared/page-header";
import { formatMoney } from "@/lib/utils";

export default function CategoriesPage() {
  const allCategories = useAppStore((s) => s.categories);
  const categories = React.useMemo(() => allCategories.filter((c) => c.status === "active"), [allCategories]);
  const auctions = useAppStore((s) => s.auctions);
  const currency = useCurrency();

  return (
    <div className="bg-background">
      <div className="border-b border-border bg-ink-950 text-paper-50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="eyebrow text-gold-400">Departments</p>
          <h1 className="mt-3 max-w-2xl font-display text-[36px] font-semibold leading-tight tracking-tight sm:text-[46px]">
            Ten collecting categories, one considered saleroom.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-200">
            Each department is led by a specialist who reviews condition, provenance and estimates before a lot is published.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => {
            const list = auctions.filter((a) => a.categoryId === c.id && (a.status === "live" || a.status === "upcoming"));
            const live = list.filter((a) => a.status === "live").length;
            const top = [...list].sort((a, b) => (b.currentBid || b.startingPrice) - (a.currentBid || a.startingPrice))[0];
            return (
              <Link
                key={c.id}
                href={`/auctions?category=${c.slug}`}
                className="group overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-md"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-ink-900">
                  <SmartImage src={c.image} alt={c.name} imgClassName="transition-transform duration-700 group-hover:scale-[1.05]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-4 font-display text-[22px] font-semibold text-paper-50 drop-shadow">{c.name}</span>
                  {c.featured && <span className="absolute top-3 right-3 rounded-sm bg-gold-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-950">Featured</span>}
                </div>
                <div className="p-5">
                  <p className="line-clamp-2 text-[13.5px] leading-relaxed text-ink-600">{c.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3.5 text-[12.5px]">
                    <span className="text-ink-500"><span className="font-semibold text-ink-900">{list.length}</span> lots open · <span className="font-semibold text-[#a3241c]">{live} live</span></span>
                    {top && <span className="tnum font-medium text-ink-700">from {formatMoney(top.status === "live" ? top.currentBid || top.startingPrice : top.startingPrice, currency, { compact: true })}</span>}
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-gold-700">
                    Browse {c.name} <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-16 rounded-xl border border-gold-200 bg-gold-50/60 px-6 py-8 text-center sm:px-10">
          <SectionHeading
            className="mb-0 justify-center text-center [&>div]:mx-auto"
            eyebrow="Have something to sell?"
            title="Consign with a specialist department"
            description="Send us photographs and documentation. A specialist will respond within two working days with an estimated range and proposed sale."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/contact" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-ink-800">Talk to the auction desk</Link>
                <Link href="/seller" className="inline-flex h-10 items-center rounded-md border border-ink-200 bg-white px-4 text-sm font-medium text-ink-900 hover:border-gold-400">Seller dashboard</Link>
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
