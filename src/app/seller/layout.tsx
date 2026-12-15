"use client";

import * as React from "react";
import {
  Bell, Boxes, FileClock, Gavel, LayoutDashboard, Percent, Settings, User as UserIcon, Wallet, Activity,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/components/providers";
import { useAppStore } from "@/store/useAppStore";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const session = useAppStore((s) => s.session);
  const notifications = useAppStore((s) => s.notifications);
  const requests = useAppStore((s) => s.requests);
  const sellerId = session?.kind === "seller" ? session.id : null;

  const unread = notifications.filter((n) => !n.read && (n.kind === "system" || n.kind === "auction" || n.kind === "dispute" || n.userId === sellerId)).length;
  const pendingRequests = React.useMemo(() => requests.filter((r) => r.sellerId === sellerId && r.status === "pending").length, [requests, sellerId]);

  const nav: NavItem[] = [
    { href: "/seller", label: "Overview", icon: LayoutDashboard, exact: true, section: "Saleroom" },
    { href: "/seller/auctions", label: "My Auctions", icon: Gavel },
    { href: "/seller/requests", label: "Auction Requests", icon: FileClock, badge: pendingRequests || undefined },
    { href: "/seller/products", label: "My Products", icon: Boxes },
    { href: "/seller/bids", label: "Bids & Activity", icon: Activity, section: "Finance" },
    { href: "/seller/earnings", label: "Sales & Earnings", icon: Wallet },
    { href: "/seller/commissions", label: "Commissions", icon: Percent },
    { href: "/seller/notifications", label: "Notifications", icon: Bell, badge: unread || undefined, section: "Account" },
    { href: "/seller/profile", label: "Seller Profile", icon: UserIcon },
    { href: "/seller/settings", label: "Settings", icon: Settings },
  ];

  return (
    <RoleGuard allow={["seller"]}>
      <DashboardShell title="Seller Dashboard" homeHref="/seller" nav={nav} theme="dark">
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
