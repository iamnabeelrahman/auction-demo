"use client";

import { useEffect, useState } from "react";

/**
 * A shared 1-second ticking clock. Each mounted component gets its own interval
 * (cheap, and avoids context plumbing). Start with `null` until mounted so
 * server-rendered markup never disagrees with the client.
 */
export function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}

export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
