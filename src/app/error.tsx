"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-6 py-20 text-center">
      <div className="mx-auto max-w-lg">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-[#e7a29a] bg-[#fdf1ef] text-[#a3241c]">
          <AlertTriangle className="size-6" />
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#a3241c]">Something went wrong</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink-950 sm:text-4xl">The gavel slipped</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-ink-500">
          An unexpected error interrupted this page. Your saved demo data is safe in this browser — try the action again, or head back to the catalogue.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[11px] text-ink-400">Reference: {error.digest}</p>}
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            onClick={reset}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-ink-900 px-5 text-sm font-semibold text-paper-50 transition-colors hover:bg-ink-800"
          >
            <RotateCcw className="size-4" /> Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border px-5 text-sm font-semibold text-ink-800 transition-colors hover:border-gold-400"
          >
            Go to homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
