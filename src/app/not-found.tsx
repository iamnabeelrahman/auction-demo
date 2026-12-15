import Link from "next/link";
import { Compass, Gavel } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#0c1526] px-6 py-20 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(900px 420px at 50% -10%, rgba(189,145,66,0.22), transparent 60%), radial-gradient(600px 380px at 100% 110%, rgba(31,62,110,0.35), transparent 60%)",
        }}
      />
      <div className="relative mx-auto max-w-lg">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/10 text-gold-300">
          <Gavel className="size-7" />
        </div>
        <p className="mt-7 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">Error 404</p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-paper-50 sm:text-5xl">
          This lot has been withdrawn
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink-300">
          The page you were looking for has been moved, sold, or never made it to the rostrum. The rest of the catalogue is right where you left it.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/auctions"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-gold-500 px-5 text-sm font-semibold text-ink-950 transition-colors hover:bg-gold-400"
          >
            <Compass className="size-4" /> Browse the catalogue
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md border border-white/20 px-5 text-sm font-semibold text-paper-50 transition-colors hover:border-gold-400/60 hover:text-gold-200"
          >
            Return to the saleroom
          </Link>
        </div>
      </div>
    </div>
  );
}
