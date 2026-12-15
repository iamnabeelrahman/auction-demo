"use client";

import * as React from "react";
import Link from "next/link";
import { HelpCircle, Mail, MessageSquareText } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TABS = ["All", "Buying", "Selling", "Payments", "Account"] as const;

export default function FaqPage() {
  const allFaqs = useAppStore((s) => s.cms.faqs);
  const faqs = React.useMemo(() => allFaqs.filter((f) => f.published), [allFaqs]);
  const [tab, setTab] = React.useState<(typeof TABS)[number]>("All");
  const [query, setQuery] = React.useState("");

  const filtered = faqs.filter((f) => {
    const inTab = tab === "All" || f.category === tab;
    const inQuery = !query.trim() || `${f.question} ${f.answer}`.toLowerCase().includes(query.trim().toLowerCase());
    return inTab && inQuery;
  });

  const grouped = TABS.filter((t) => t !== "All").map((cat) => ({ cat, items: filtered.filter((f) => f.category === cat) })).filter((g) => g.items.length > 0);

  return (
    <div className="bg-background">
      <div className="border-b border-border bg-paper-100/70">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <p className="eyebrow text-gold-700">Help centre</p>
          <h1 className="mt-2 font-display text-[36px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[44px]">Frequently asked questions</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Answers to the questions our bidders and consignors ask most often. Can&apos;t find what you need? The auction desk is a message away.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
                  tab === t ? "border-ink-900 bg-ink-900 text-paper-50" : "border-border bg-white text-ink-600 hover:border-gold-400",
                )}
                aria-pressed={tab === t}
              >
                {t}
              </button>
            ))}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search FAQs…"
              aria-label="Search FAQs"
              className="ml-auto h-9 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-gold-500 sm:w-56"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-paper-50 px-6 py-14 text-center">
            <HelpCircle className="mx-auto size-7 text-ink-300" />
            <p className="mt-3 font-semibold text-ink-800">No answers match your search</p>
            <p className="mt-1 text-sm text-ink-500">Try a different keyword or ask the auction desk directly.</p>
          </div>
        ) : tab === "All" && !query ? (
          <div className="space-y-8">
            {grouped.map((g) => (
              <div key={g.cat}>
                <h2 className="mb-2 font-display text-xl font-semibold text-ink-900">{g.cat}</h2>
                <div className="rounded-xl border border-border bg-card px-5 shadow-xs">
                  <Accordion type="single" collapsible>
                    {g.items.map((f) => (
                      <AccordionItem key={f.id} value={f.id}>
                        <AccordionTrigger>{f.question}</AccordionTrigger>
                        <AccordionContent>{f.answer}</AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card px-5 shadow-xs">
            <Accordion type="single" collapsible>
              {filtered.map((f) => (
                <AccordionItem key={f.id} value={f.id}>
                  <AccordionTrigger>
                    <span>{f.question} <span className="ml-1.5 rounded-sm bg-paper-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-500">{f.category}</span></span>
                  </AccordionTrigger>
                  <AccordionContent>{f.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-6">
            <MessageSquareText className="size-5 text-gold-700" />
            <p className="mt-3 font-display text-xl font-semibold text-ink-900">Ask the auction desk</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">Questions about a specific lot, condition report or consignment.</p>
            <Button asChild variant="outline" className="mt-4"><Link href="/contact">Contact us</Link></Button>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <Mail className="size-5 text-gold-700" />
            <p className="mt-3 font-display text-xl font-semibold text-ink-900">Read the Conditions of Sale</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">The full terms that govern every Darbar Auctions sale.</p>
            <Button asChild variant="outline" className="mt-4"><Link href="/terms">Terms &amp; Conditions</Link></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
