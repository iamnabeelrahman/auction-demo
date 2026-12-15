"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster, toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { TooltipProvider } from "@/components/ui/misc";
import { DemoSwitcher } from "@/components/layout/demo-switcher";
import { LogoMark } from "@/components/shared/logo";

function Rehydrate() {
  React.useEffect(() => {
    let cancelled = false;
    const persist = useAppStore.persist;
    const finish = () => {
      if (cancelled) return;
      const s = useAppStore.getState();
      s.syncClock(Date.now());
      s.setHydrated(true);
    };
    try {
      const p = persist.rehydrate();
      if (p && typeof (p as Promise<void>).then === "function") {
        (p as Promise<void>).then(finish, finish);
      } else {
        finish();
      }
    } catch {
      finish();
    }
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

function ClockTicker() {
  React.useEffect(() => {
    const id = window.setInterval(() => {
      const s = useAppStore.getState();
      if (s.hydrated) s.syncClock(Date.now());
    }, 4000);
    return () => window.clearInterval(id);
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Rehydrate />
      <ClockTicker />
      {children}
      <DemoSwitcher />
      <Toaster
        position="top-center"
        closeButton
        toastOptions={{
          style: {
            background: "#0f1b31",
            border: "1px solid #243758",
            color: "#f8f5ef",
            borderRadius: "8px",
            fontSize: "13px",
          },
          classNames: {
            description: "!text-ink-300",
            actionButton: "!bg-gold-500 !text-ink-950",
            cancelButton: "!bg-white/10 !text-paper-50",
          },
        }}
      />
    </TooltipProvider>
  );
}

/**
 * Store data (auctions with live clocks, persisted edits) only renders on the
 * client after hydration, so server and client markup always agree.
 */
export function StoreGate({ children, variant = "page" }: { children?: React.ReactNode; variant?: "page" | "app" }) {
  const hydrated = useAppStore((s) => s.hydrated);
  if (hydrated) return <>{children}</>;
  return (
    <div
      className={
        variant === "app"
          ? "flex min-h-dvh items-center justify-center bg-[#0c1526]"
          : "flex min-h-[70vh] flex-col items-center justify-center gap-5 bg-background"
      }
    >
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <LogoMark size={48} />
        <div className="flex items-center gap-2 text-sm text-ink-400">
          <Loader2 className="size-4 animate-spin" />
          <span>Opening the saleroom…</span>
        </div>
      </div>
    </div>
  );
}

/** Route guard for dashboard areas. Redirects to /login when the role is wrong. */
export function RoleGuard({ allow, children }: { allow: Array<"staff" | "seller" | "bidder">; children: React.ReactNode }) {
  const hydrated = useAppStore((s) => s.hydrated);
  const session = useAppStore((s) => s.session);
  const pathname = usePathname();
  const router = useRouter();
  const allowed = session ? allow.includes(session.kind) : false;

  React.useEffect(() => {
    if (!hydrated) return;
    if (!session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (!allowed) {
      // Send users to their own dashboard rather than a dead end
      const home = session.kind === "staff" ? "/admin" : session.kind === "seller" ? "/seller" : "/user";
      router.replace(home);
    }
  }, [hydrated, session, allowed, pathname, router]);

  if (!hydrated) return <StoreGate variant="app" />;
  if (!session || !allowed) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0c1526]">
        <div className="flex items-center gap-2 text-sm text-ink-300">
          <Loader2 className="size-4 animate-spin" /> Checking access…
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

/** Helper for toast feedback after store actions. */
export function notifyResult(result: { ok: boolean; message: string }) {
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
  return result.ok;
}
