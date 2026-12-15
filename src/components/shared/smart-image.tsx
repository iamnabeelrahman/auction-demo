"use client";

import * as React from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

const FALLBACK = "/images/fallback.svg";

/**
 * Image with graceful fallback. All artwork ships locally so failures should be
 * rare, but a missing or broken file still renders an on-brand placeholder.
 */
export function SmartImage({
  src, alt, className, imgClassName, priority, sizes, fill = true,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  sizes?: string;
  fill?: boolean;
}) {
  const [failed, setFailed] = React.useState(false);
  const finalSrc = failed ? FALLBACK : src;

  return (
    <span className={cn("relative block overflow-hidden bg-ink-900", fill && "absolute inset-0", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={finalSrc}
        alt={alt}
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        onError={() => setFailed(true)}
        className={cn("h-full w-full object-cover", imgClassName)}
      />
      {failed && <ImageOff className="pointer-events-none absolute bottom-2 right-2 size-4 text-gold-400/70" aria-hidden />}
    </span>
  );
}
