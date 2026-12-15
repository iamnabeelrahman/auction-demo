import * as React from "react";
import { cn, initials } from "@/lib/utils";

export function Avatar({
  name, hue = 220, size = "md", className, ring,
}: {
  name: string;
  hue?: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  ring?: boolean;
}) {
  const sizes: Record<string, string> = {
    xs: "size-6 text-[10px]",
    sm: "size-8 text-[11px]",
    md: "size-9 text-xs",
    lg: "size-12 text-sm",
    xl: "size-20 text-xl",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide text-white select-none",
        sizes[size],
        ring && "ring-2 ring-white/80 shadow-sm",
        className,
      )}
      style={{
        background: `linear-gradient(140deg, hsl(${hue} 34% 46%), hsl(${(hue + 28) % 360} 30% 30%))`,
      }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
