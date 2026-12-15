"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Subtle mount reveal used for hero copy and section intros. Pure CSS keyframes
 * (no animation library) so it stays lightweight and SSR-safe.
 */
export function Reveal({
  children, className, delay = 0, as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li" | "span";
}) {
  return (
    <Tag className={cn("animate-fade-up", className)} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}
