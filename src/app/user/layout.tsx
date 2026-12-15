"use client";

import * as React from "react";
import {
  Bell, CreditCard, Gavel, Heart, LayoutDashboard, Settings, Trophy, User as UserIcon, Wallet, XCircle, Activity,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/components/providers";
import { useAppStore } from "@/store/useAppStore";
import type { Session } from "@/types";

export default function UserLayout({ children }: { children: React.ReactNode }) {
  const session = useAppStore((s) => s.session);
  const notifications = useAppStore((s) => s.notifications);
  const bids = useAppStore((s) => s.bids);
  const userId = session?.kind === "bidder" ? session.id : null;

  const unread = userId ? notifications.filter((n) => n.userId === userId && !n.read).length : 0;


  // Counts derived from live bid state (memoised on store slices)
  const activeCount = React.useMemo(() => {
    if (!userId) return 0;
    const auctionIds = new Set(bids.filter((b) => b.bidderId === userId && b.status === "leading").map((b) => b.auctionId));
    return auctionIds.size;
  }, [bids, userId]);

  const nav: NavItem[] = [
    { href: "/user", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/user/bids", label: "All My Bids", icon: Gavel },
    { href: "/user/active-bids", label: "Active Bids", icon: Activity, badge: activeCount || undefined },
    { href: "/user/won", label: "Won Auctions", icon: Trophy },
    { href: "/user/lost", label: "Lost Auctions", icon: XCircle },
    { href: "/user/watchlist", label: "Watchlist", icon: Heart },
    { href: "/user/notifications", label: "Notifications", icon: Bell, badge: unread || undefined },
    { href: "/user/payments", label: "Payment History", icon: CreditCard },
    { href: "/user/profile", label: "My Profile", icon: UserIcon },
    { href: "/user/settings", label: "Settings", icon: Settings },
  ];

  return (
    <RoleGuard allow={["bidder"]}>
      <DashboardShell title="Bidder Dashboard" homeHref="/user" nav={nav} theme="dark">
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}

export type { Session };
