import Link from "next/link";
import { cn } from "@/lib/utils";
import { SITE } from "@/lib/constants";

export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cn("shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id="lm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d3155" />
          <stop offset="1" stopColor="#0a1322" />
        </linearGradient>
        <linearGradient id="lm-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0e0b6" />
          <stop offset="0.55" stopColor="#cfa856" />
          <stop offset="1" stopColor="#a17533" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="10" fill="url(#lm-bg)" />
      <rect x="5" y="5" width="54" height="54" rx="7" fill="none" stroke="url(#lm-gold)" strokeOpacity="0.65" strokeWidth="1.4" />
      <text x="32" y="44.5" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="36" fill="url(#lm-gold)">D</text>
    </svg>
  );
}

export function Logo({ dark = false, className, href = "/", compact = false }: { dark?: boolean; className?: string; href?: string; compact?: boolean }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label={`${SITE.name} — home`}>
      <LogoMark size={compact ? 32 : 38} />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={cn("font-display text-[19px] font-bold tracking-[0.02em]", dark ? "text-paper-50" : "text-ink-900")}>
            Darbar <span className="font-medium">Auctions</span>
          </span>
          <span className={cn("mt-1 text-[9px] font-semibold uppercase tracking-[0.28em]", dark ? "text-gold-400" : "text-gold-700")}>
            Est. Mumbai · MMXXIII
          </span>
        </span>
      )}
    </Link>
  );
}
