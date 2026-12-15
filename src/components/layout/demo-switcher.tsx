"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogIn, RotateCcw, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { DEMO_IDENTITIES } from "@/lib/constants";
import { Avatar } from "@/components/shared/avatar";
import { cn } from "@/lib/utils";

/**
 * Floating "demonstration mode" pill. Lets the presenter switch between the
 * five seeded roles from anywhere in the app without signing out.
 */
export function DemoSwitcher() {
  const hydrated = useAppStore((s) => s.hydrated);
  const session = useAppStore((s) => s.session);
  const actor = useCurrentActor();
  const loginAs = useAppStore((s) => s.loginAs);
  const logout = useAppStore((s) => s.logout);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close the panel on route change
  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Do not show on the dedicated sign-in screen (it already exposes roles)
  if (pathname === "/login" || !hydrated) return null;

  const activeKey =
    session?.kind === "staff"
      ? actor.staff?.id === "staff-002"
        ? "admin"
        : actor.staff?.id === "staff-003"
          ? "auction_manager"
          : "super_admin"
      : session?.kind === "seller"
        ? "seller"
        : session?.kind === "bidder"
          ? "bidder"
          : null;

  const switchTo = (key: string) => {
    const res = loginAs(key);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    const ident = DEMO_IDENTITIES.find((d) => d.key === key)!;
    setOpen(false);
    toast.success(`Now presenting as ${ident.name}`, { description: ident.roleLabel });
    router.push(ident.home);
  };

  return (
    <div ref={panelRef} className="fixed right-4 bottom-4 z-[80] flex flex-col items-end gap-2 sm:right-6 sm:bottom-6 print:hidden">
      {open && (
          <div
            className="w-[min(92vw,380px)] origin-bottom-right overflow-hidden rounded-xl border border-white/10 bg-[#0c1526] text-paper-50 shadow-[0_24px_60px_-12px_rgba(5,10,20,0.6)] animate-[fade-up_0.18s_cubic-bezier(0.16,1,0.3,1)_both]"
            role="dialog"
            aria-label="Demo role switcher"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 pt-4 pb-3.5">
              <div>
                <p className="eyebrow text-gold-400">Demonstration mode</p>
                <p className="mt-1 font-display text-lg leading-tight text-paper-50">Switch viewing role</p>
                <p className="mt-0.5 text-xs text-ink-300">Jump between seeded personas — no password needed.</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-md p-1.5 text-ink-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close role switcher"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto scroll-dark p-2.5">
              {DEMO_IDENTITIES.map((ident) => {
                const active = ident.key === activeKey;
                return (
                  <button
                    key={ident.key}
                    onClick={() => switchTo(ident.key)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer",
                      active ? "bg-gold-500/15 ring-1 ring-gold-500/40" : "hover:bg-white/6",
                    )}
                  >
                    <Avatar name={ident.name} hue={[212, 340, 160, 30, 214][DEMO_IDENTITIES.indexOf(ident)]} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-semibold text-paper-50">{ident.label}</span>
                        {active && <span className="rounded-sm bg-gold-500 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-ink-950">Viewing</span>}
                      </span>
                      <span className="block truncate text-[11px] text-ink-300">{ident.name} · {ident.email}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-white/[0.03] px-4 py-3">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-paper-50 transition-colors hover:bg-white/10"
              >
                <LogIn className="size-3.5" /> Sign-in screen
              </Link>
              {session && (
                <button
                  onClick={() => {
                    logout();
                    setOpen(false);
                    toast.success("Signed out — viewing as guest");
                    router.push("/");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-paper-50 transition-colors hover:bg-white/10 cursor-pointer"
                >
                  Sign out
                </button>
              )}
              <button
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    window.setTimeout(() => setConfirmReset(false), 3500);
                    return;
                  }
                  resetDemo();
                  setConfirmReset(false);
                  setOpen(false);
                  toast.success("Demo data reset to its original state");
                  router.push("/");
                }}
                className={cn(
                  "ml-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  confirmReset ? "bg-destructive text-white" : "text-ink-300 hover:bg-white/10 hover:text-white",
                )}
              >
                <RotateCcw className="size-3.5" /> {confirmReset ? "Tap again to reset" : "Reset demo data"}
              </button>
            </div>
          </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "group inline-flex items-center gap-2.5 rounded-full border py-1.5 pr-3 pl-1.5 shadow-[0_12px_32px_-8px_rgba(5,10,20,0.5)] backdrop-blur-md transition-all cursor-pointer",
          "border-white/15 bg-[#0c1526]/95 text-paper-50 hover:border-gold-500/60",
        )}
        aria-label="Open demo role switcher"
        aria-expanded={open}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-gold-500 text-ink-950">
          <ShieldCheck className="size-4" />
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-gold-400">Demo · {actor.roleLabel}</span>
          <span className="block max-w-[150px] truncate text-[13px] font-semibold">{session ? actor.name : "Guest — switch role"}</span>
        </span>
        <ChevronDown className={cn("size-4 text-ink-300 transition-transform", open && "rotate-180")} />
      </button>
    </div>
  );
}
