"use client";

import * as React from "react";
import Link from "next/link";
import { BadgeCheck, Banknote, ChevronRight, Eye, Gavel, Scale, ShieldCheck, Truck, Users } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/shared/smart-image";

const STEPS = [
  { n: "01", t: "Register & verify", d: "Create your account, complete KYC and place a refundable security deposit to unlock bidding. Verification typically takes one working day.", icon: BadgeCheck },
  { n: "02", t: "Explore & watch", d: "Browse catalogues by department, request condition reports and save lots to your watchlist. You'll receive closing reminders for anything you watch.", icon: Eye },
  { n: "03", t: "Place your bid", d: "Bid at or above the published minimum increment. If another bidder overtakes you, we notify you immediately so you can respond.", icon: Gavel },
  { n: "04", t: "Win & settle", d: "At close, the leading bidder wins subject to reserve. Pay the hammer price plus buyer's premium within 7 days; we arrange insured delivery or collection.", icon: Banknote },
];

const BIDDING_RULES = [
  ["Increments", "Each lot publishes a minimum increment. Bids below current bid + increment are not accepted. Increments step up in bands as the price rises."],
  ["Anti-sniping", "Any bid placed in the last two minutes of a lot's closing time extends the close by a further two minutes, giving every bidder a fair chance to respond."],
  ["Reserve price", "Where a lot carries a reserve, the lot is only sold if bidding reaches it. The reserve is never higher than the low estimate published by the specialist."],
  ["Buyer's premium", "A premium of 12% inclusive of GST is added to the hammer price of every sold lot. The total payable is always shown before you confirm your bid."],
  ["Binding bids", "Bids, once placed, are binding. They may only be withdrawn where a clear clerical error is established by our auction desk."],
  ["Payment & delivery", "Payment is due within 7 days of close. Funds are held in escrow until you confirm receipt, after which insured delivery or collection is arranged."],
];

export default function HowItWorksPage() {
  const allFaqs = useAppStore((s) => s.cms.faqs);
  const faqs = React.useMemo(() => allFaqs.filter((f) => f.published), [allFaqs]);

  return (
    <div className="bg-background">
      <div className="relative overflow-hidden bg-ink-950 text-paper-50">
        <SmartImage src="/images/auctions/collectibles-pocketwatch.jpg" alt="" imgClassName="object-cover opacity-25" priority />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/50" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="eyebrow text-gold-400">A simple, transparent process</p>
          <h1 className="mt-3 max-w-2xl font-display text-[36px] font-semibold leading-tight tracking-tight sm:text-[48px]">
            How bidding works at Darbar Auctions
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-200">
            From registration to settlement — four clear steps, no hidden fees, and a specialist on call throughout.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="gold" size="lg"><Link href="/register">Create a bidder account</Link></Button>
            <Button asChild variant="dark" size="lg"><Link href="/auctions?status=live">Browse live auctions</Link></Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold tracking-[0.2em] text-gold-700">{s.n}</span>
                <span className="flex size-10 items-center justify-center rounded-md border border-gold-200 bg-gold-50 text-gold-700"><s.icon className="size-5" /></span>
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink-900">{s.t}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-gold-700">The rules of the room</p>
            <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight text-ink-900 sm:text-[36px]">Bidding rules, in plain language</h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">
              Our Conditions of Sale govern every auction. Here are the six rules that matter most before you place a bid.
            </p>
            <div className="mt-6 rounded-xl border border-border bg-card p-5">
              <div className="flex items-start gap-3">
                <Scale className="mt-0.5 size-5 shrink-0 text-gold-700" />
                <p className="text-[13px] leading-relaxed text-ink-600">
                  The full <Link href="/terms" className="font-semibold text-gold-800 underline underline-offset-2">Conditions of Sale</Link> and{" "}
                  <Link href="/privacy" className="font-semibold text-gold-800 underline underline-offset-2">Privacy Policy</Link> are published on this site and incorporated into every sale.
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-7">
            <Accordion type="single" collapsible defaultValue="r-0" className="rounded-xl border border-border bg-card px-6 shadow-xs">
              {BIDDING_RULES.map(([q, a], i) => (
                <AccordionItem key={q} value={`r-${i}`}>
                  <AccordionTrigger>{q}</AccordionTrigger>
                  <AccordionContent>{a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, t: "Escrow-protected payments", d: "Funds are released to sellers only after delivery is confirmed." },
            { icon: Truck, t: "Insured delivery", d: "Specialist handlers and tracked logistics across India." },
            { icon: Users, t: "Human support", d: "Concierge desk available six days a week, before and after the sale." },
          ].map((f) => (
            <div key={f.t} className="flex gap-4 rounded-xl border border-border bg-paper-50 p-5">
              <f.icon className="mt-0.5 size-5 shrink-0 text-gold-700" />
              <div>
                <p className="font-display text-lg font-semibold text-ink-900">{f.t}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{f.d}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <h2 className="font-display text-[26px] font-semibold text-ink-900">Frequently asked questions</h2>
          <div className="mt-4 rounded-xl border border-border bg-card px-6 shadow-xs">
            <Accordion type="single" collapsible>
              {faqs.slice(0, 7).map((f, i) => (
                <AccordionItem key={f.id} value={`f-${i}`}>
                  <AccordionTrigger>{f.question}</AccordionTrigger>
                  <AccordionContent>{f.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
          <div className="mt-5">
            <Button asChild variant="outline"><Link href="/faq">See all FAQs <ChevronRight /></Link></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
