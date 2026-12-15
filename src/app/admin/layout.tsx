"use client";

import * as React from "react";
import {
  Activity, BarChart3, Bell, Boxes, Building2, CreditCard, FileClock, FileText, FolderTree, Gavel, Headphones, LayoutDashboard,
  LayoutTemplate, LifeBuoy, ListChecks, Package, Percent, ScrollText, Settings, ShieldCheck, ShoppingBag, Tags, Users, Wallet,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { RoleGuard } from "@/components/providers";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = useCurrentActor();
  const notifications = useAppStore((s) => s.notifications);
  const auctions = useAppStore((s) => s.auctions);
  const disputes = useAppStore((s) => s.disputes);
  const orders = useAppStore((s) => s.orders);
  const requests = useAppStore((s) => s.requests);

  const unread = notifications.filter((n) => !n.read && (n.kind === "system" || n.kind === "auction" || n.kind === "dispute" || n.kind === "payment")).length;
  const openDisputes = disputes.filter((d) => d.status === "open" || d.status === "escalated" || d.status === "under_review").length;
  const pendingOrders = orders.filter((o) => o.status === "pending_payment").length;
  const pendingRequests = requests.filter((r) => r.status === "pending").length;
  const liveAuctions = auctions.filter((a) => a.status === "live").length;

  const nav: NavItem[] = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true, section: "Command" },
    { href: "/admin/reports", label: "Reports & Analytics", icon: BarChart3, permission: ["reports.view", "reports.export"] },
    { href: "/admin/activity", label: "Audit Logs", icon: ScrollText, permission: ["audit.view", "reports.view"] },

    { href: "/admin/auctions", label: "Auction Management", icon: Gavel, permission: ["auctions.view", "auctions.create", "auctions.edit", "auctions.publish", "auctions.close"], badge: liveAuctions || undefined, section: "Saleroom" },
    { href: "/admin/requests", label: "Auction Requests", icon: FileClock, permission: ["auctions.view", "auctions.publish", "auctions.create"], badge: pendingRequests || undefined },
    { href: "/admin/bids", label: "Bid Management", icon: ListChecks, permission: ["bids.view", "bids.manage", "bids.export"] },
    { href: "/admin/categories", label: "Categories", icon: FolderTree, permission: ["auctions.view", "auctions.edit", "cms.edit"] },
    { href: "/admin/products", label: "Product Management", icon: Boxes, permission: ["auctions.view", "sellers.view"] },

    { href: "/admin/users", label: "User Management", icon: Users, permission: ["users.view", "users.edit", "users.suspend"], section: "People" },
    { href: "/admin/sellers", label: "Seller Management", icon: Building2, permission: ["sellers.view", "sellers.approve", "sellers.edit"] },
    { href: "/admin/admins", label: "Admin Management", icon: ShieldCheck, permission: ["admins.manage", "settings.roles"] },
    { href: "/admin/roles", label: "Roles & Permissions", icon: Tags, permission: ["roles.manage", "settings.roles"] },

    { href: "/admin/payments", label: "Payments & Transactions", icon: CreditCard, permission: ["payments.view", "payments.payout", "payments.refund"], section: "Commerce" },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag, permission: ["payments.view", "payments.payout"], badge: pendingOrders || undefined },
    { href: "/admin/disputes", label: "Disputes & Complaints", icon: LifeBuoy, permission: ["payments.view", "users.suspend", "payments.refund"], badge: openDisputes || undefined },
    { href: "/admin/commissions", label: "Commissions", icon: Percent, permission: ["payments.view", "payments.payout"] },

    { href: "/admin/cms", label: "CMS Management", icon: LayoutTemplate, permission: ["cms.view", "cms.edit", "cms.publish"], section: "Content" },
    { href: "/admin/notifications", label: "Notifications", icon: Bell, badge: unread || undefined },
    { href: "/admin/support", label: "Help & Support", icon: Headphones },

    { href: "/admin/settings", label: "Platform Settings", icon: Settings, permission: ["settings.view", "settings.edit"], section: "System" },
  ];

  void actor;
  void Wallet;
  void Package;
  void Activity;
  void FileText;

  return (
    <RoleGuard allow={["staff"]}>
      <DashboardShell title="Admin Console" homeHref="/admin" nav={nav} theme="dark" accountLabel={`${actor.roleLabel} · Staff`}>
        {children}
      </DashboardShell>
    </RoleGuard>
  );
}
