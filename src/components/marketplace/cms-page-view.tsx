"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function CmsPageView({ slug, fallbackTitle }: { slug: string; fallbackTitle?: string }) {
  const page = useAppStore((s) => s.cms.pages.find((p) => p.slug === slug));

  if (!page || page.status !== "published") {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <FileText className="size-10 text-ink-300" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink-900">{fallbackTitle ?? "Page not available"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page hasn&apos;t been published yet. It can be managed from the CMS module in the admin dashboard.
        </p>
        <Button asChild className="mt-6"><Link href="/">Back to home</Link></Button>
      </div>
    );
  }

  const paragraphs = page.body.split("\n\n").filter(Boolean);

  return (
    <div className="bg-background">
      <div className="border-b border-border bg-paper-100/70">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <nav className="flex items-center gap-1.5 text-[12px] text-ink-400" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-ink-800">Home</Link><span>/</span><span className="text-ink-700">{page.title}</span>
          </nav>
          <h1 className="mt-3 font-display text-[36px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[44px]">{page.title}</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{page.excerpt}</p>
          <p className="mt-4 text-[12px] text-ink-400">Last updated {formatDate(page.updatedAt)} · Managed via CMS</p>
        </div>
      </div>

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs sm:p-10">
          {paragraphs.map((para, i) => {
            const isNumbered = /^\d+\.\s/.test(para);
            const [head, ...rest] = para.split("\n");
            if (para.includes("\n") && head.length < 80) {
              return (
                <section key={i} className={isNumbered ? "mt-6 first:mt-0" : "mt-8 first:mt-0"}>
                  <h2 className="font-display text-[20px] font-semibold text-ink-900">{head.replace(/^\d+\.\s/, "")}</h2>
                  <div className="mt-2 space-y-2">
                    {rest.map((line, j) => (
                      <p key={j} className="text-[15px] leading-[1.85] text-ink-700">{line}</p>
                    ))}
                  </div>
                </section>
              );
            }
            return (
              <p key={i} className="mt-4 text-[15px] leading-[1.85] text-ink-700 first:mt-0">{para}</p>
            );
          })}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-ink-950 px-6 py-6 text-paper-50">
          <div>
            <p className="font-display text-xl font-semibold">Still have a question?</p>
            <p className="mt-1 text-[13px] text-ink-300">The auction desk is available six days a week.</p>
          </div>
          <Button asChild variant="gold"><Link href="/contact">Contact us <ArrowRight /></Link></Button>
        </div>
      </article>
    </div>
  );
}
