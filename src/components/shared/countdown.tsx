"use client";

import * as React from "react";
import { useNow } from "@/hooks/useNow";
import { cn, getTimeParts } from "@/lib/utils";

type Variant = "inline" | "boxes" | "compact";

/**
 * Hydration-safe live countdown. Renders a neutral placeholder until mounted.
 */
export function Countdown({
  to, variant = "inline", prefix, className, endedLabel = "Auction ended", onEnd,
}: {
  to: string;
  variant?: Variant;
  prefix?: string;
  className?: string;
  endedLabel?: string;
  onEnd?: () => void;
}) {
  const now = useNow(1000);
  const fired = React.useRef(false);

  React.useEffect(() => {
    fired.current = false;
  }, [to]);

  React.useEffect(() => {
    if (now === null) return;
    const parts = getTimeParts(to, now);
    if (parts.ended && !fired.current) {
      fired.current = true;
      onEnd?.();
    }
  }, [now, to, onEnd]);

  if (now === null) {
    if (variant === "boxes") {
      return (
        <div className={cn("flex items-center gap-1.5", className)} aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex h-12 w-12 items-center justify-center rounded-md border border-ink-700/60 bg-ink-900/60">
              <span className="h-4 w-6 rounded-sm bg-white/10" />
            </span>
          ))}
        </div>
      );
    }
    return <span className={cn("tnum text-ink-400", className)}>— —:— —</span>;
  }

  const p = getTimeParts(to, now);

  if (p.ended) {
    return <span className={cn("text-ink-500", className)}>{endedLabel}</span>;
  }

  const urgent = p.totalMs <= 60 * 60 * 1000;

  if (variant === "boxes") {
    const cells: [number, string][] = [
      [p.days, "Days"],
      [p.hours, "Hours"],
      [p.minutes, "Min"],
      [p.seconds, "Sec"],
    ];
    return (
      <div className={cn("flex items-start gap-1.5", className)} role="timer" aria-live="off">
        {cells.map(([v, label]) => (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "tnum flex h-12 w-12 items-center justify-center rounded-md border text-lg font-semibold tabular-nums sm:h-14 sm:w-14 sm:text-2xl",
                  urgent
                    ? "border-[#e7a29a] bg-[#fdf1ef] text-[#a3241c]"
                    : "border-border bg-white text-ink-900 shadow-xs",
                )}
              >
                {String(v).padStart(2, "0")}
              </span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">{label}</span>
            </div>
            {label !== "Sec" && <span className="pt-2 text-lg text-ink-300 sm:pt-3">:</span>}
          </React.Fragment>
        ))}
      </div>
    );
  }

  if (variant === "compact") {
    let text: string;
    if (p.days > 0) text = `${p.days}d ${p.hours}h`;
    else if (p.hours > 0) text = `${p.hours}h ${p.minutes}m`;
    else text = `${p.minutes}m ${String(p.seconds).padStart(2, "0")}s`;
    return (
      <span className={cn("tnum inline-flex items-center gap-1 font-semibold tabular-nums", urgent ? "text-[#a3241c]" : "text-ink-900", className)}>
        {prefix && <span className="font-normal text-ink-400">{prefix}</span>}
        {text}
      </span>
    );
  }

  let text: string;
  if (p.days > 0) text = `${p.days}d ${p.hours}h ${p.minutes}m`;
  else if (p.hours > 0) text = `${p.hours}h ${p.minutes}m ${String(p.seconds).padStart(2, "0")}s`;
  else text = `${p.minutes}m ${String(p.seconds).padStart(2, "0")}s`;
  return (
    <span className={cn("tnum tabular-nums", className, urgent && "font-semibold text-[#a3241c]")}>
      {prefix && <span className="mr-1 font-normal text-ink-500">{prefix}</span>}
      {text}
    </span>
  );
}
