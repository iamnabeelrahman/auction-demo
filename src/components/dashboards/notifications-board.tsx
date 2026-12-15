"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bell, BellRing, CheckCheck, Clock3, CreditCard, Gavel, Settings2, ShieldAlert, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { PageHeader, EmptyState } from "@/components/shared/page-header";
import { relTime } from "@/components/dashboards/widgets";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { NotificationKind } from "@/types";

const KIND_ICON: Record<NotificationKind, React.ElementType> = {
  outbid: Gavel, ending: Clock3, won: Trophy, payment: CreditCard, auction: BellRing, system: Settings2, dispute: ShieldAlert,
};

const KIND_COPY: Record<NotificationKind, string> = {
  outbid: "Outbid", ending: "Ending soon", won: "Won", payment: "Payment", auction: "Auctions", system: "System", dispute: "Disputes",
};

export function NotificationsBoard({ scope }: { scope: "bidder" | "seller" | "staff" }) {
  const actor = useCurrentActor();
  const notifications = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAll = useAppStore((s) => s.markAllNotificationsRead);
  const session = useAppStore((s) => s.session);
  const [tab, setTab] = React.useState<"all" | "unread">("all");
  const [kind, setKind] = React.useState<"all" | NotificationKind>("all");

  // Bidders see notifications addressed to them. Sellers/staff see system + auction + dispute broadcasts.
  const mine = React.useMemo(() => {
    if (scope === "bidder") return notifications.filter((n) => n.userId === session?.id);
    if (scope === "seller") return notifications.filter((n) => n.kind === "auction" || n.kind === "dispute" || n.kind === "system" || n.userId === session?.id);
    return notifications;
  }, [notifications, scope, session?.id]);

  const unread = mine.filter((n) => !n.read).length;
  const kinds = Array.from(new Set(mine.map((n) => n.kind)));
  const list = mine
    .filter((n) => (tab === "unread" ? !n.read : true) && (kind === "all" || n.kind === kind))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  const markAllNow = () => {
    markAll(scope === "bidder" ? session?.id : scope === "seller" ? "seller" : undefined);
    toast.success("All notifications marked as read");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Notifications"
        title="Your notification centre"
        description="Outbid alerts, closing reminders, settlement updates and platform announcements."
        actions={
          <Button variant="outline" size="sm" onClick={markAllNow} disabled={scope !== "staff" && unread === 0}>
            <CheckCheck /> Mark all as read {unread > 0 ? `(${unread})` : ""}
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5">
          {(["all", "unread"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn("rounded-md px-3 py-1.5 text-[13px] font-medium capitalize transition-colors cursor-pointer", tab === t ? "bg-ink-900 text-paper-50" : "text-ink-600 hover:bg-paper-200")}
              aria-pressed={tab === t}
            >
              {t} <span className={cn("tnum ml-1 text-[11px]", tab === t ? "text-gold-300" : "text-ink-400")}>{t === "all" ? mine.length : unread}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setKind("all")}
            className={cn("rounded-full border px-3 py-1 text-[12px] font-medium cursor-pointer", kind === "all" ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-500 hover:border-gold-300")}
          >
            All types
          </button>
          {kinds.map((k) => {
            const Icon = KIND_ICON[k];
            return (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[12px] font-medium cursor-pointer", kind === k ? "border-gold-500 bg-gold-50 text-gold-900" : "border-border text-ink-500 hover:border-gold-300")}
              >
                <Icon className="size-3.5" /> {KIND_COPY[k]}
              </button>
            );
          })}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<Bell />} title={tab === "unread" ? "You're all caught up" : "No notifications"} description={tab === "unread" ? "There are no unread notifications right now." : "Notifications about your bids and account will appear here."} />
      ) : (
        <ul className="space-y-2.5">
          {list.map((n) => {
            const Icon = KIND_ICON[n.kind];
            return (
              <li key={n.id} className={cn("flex items-start gap-4 rounded-lg border px-4 py-4 transition-colors sm:px-5", n.read ? "border-border bg-card" : "border-gold-300 bg-gold-50/60")}>
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full border", n.read ? "border-border bg-paper-100 text-ink-500" : "border-gold-300 bg-white text-gold-700")}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14px] font-semibold text-ink-900">{n.title}</p>
                    {!n.read && <span className="size-2 rounded-full bg-[#c2281f]" aria-label="Unread" />}
                    <span className="text-[11px] text-ink-400">{relTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-600">{n.message}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {n.link && (
                      <Button asChild size="sm" variant={n.read ? "outline" : "dark"}>
                        <Link href={n.link} onClick={() => markRead(n.id)}>Open <ArrowRight className="size-3.5" /></Link>
                      </Button>
                    )}
                    {!n.read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          markRead(n.id);
                          toast.success("Marked as read");
                        }}
                      >
                        Mark as read
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
