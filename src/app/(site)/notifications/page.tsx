"use client";

import * as React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationsBoard } from "@/components/dashboards/notifications-board";
import { Button } from "@/components/ui/button";

// Public route — used by the site header bell. Redirects logged-in users to their role inbox.
export default function SiteNotificationsPage() {
  const actor = useCurrentActor();
  const session = useAppStore((s) => s.session);
  const scope = session?.kind === "bidder" ? "bidder" : session?.kind === "seller" ? "seller" : session?.kind === "staff" ? "staff" : null;

  if (!scope) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-xs">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-gold-200 bg-gold-50 text-gold-700"><Bell className="size-5" /></span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink-900">Sign in to see your notifications</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Outbid alerts, closing reminders and settlement updates are tied to your account.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button asChild><Link href="/login?next=/notifications">Sign in</Link></Button>
            <Button asChild variant="outline"><Link href="/register">Create account</Link></Button>
          </div>
          <p className="mt-4 text-[12px] text-ink-400">Presenting? Use the floating Demo switcher to enter as a demo bidder.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <NotificationsBoard scope={scope} />
    </div>
  );
}
