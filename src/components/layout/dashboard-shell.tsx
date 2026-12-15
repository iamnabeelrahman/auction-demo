"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, ChevronLeft, ChevronRight, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { toast } from "sonner";
import type { LucideIcon } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor, hasPermission } from "@/hooks/useSession";
import { Avatar } from "@/components/shared/avatar";
import { LogoMark } from "@/components/shared/logo";
import { cn } from "@/lib/utils";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/misc";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: string | string[];
  badge?: number | "dot";
  exact?: boolean;
  section?: string;
}

export interface DashboardShellProps {
  title: string;
  homeHref: string;
  nav: NavItem[];
  theme?: "dark" | "light";
  children: React.ReactNode;
  /** Optional custom account menu label above the name */
  accountLabel?: string;
}

export function DashboardShell({ title, homeHref, nav, theme = "dark", children, accountLabel }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const actor = useCurrentActor();
  const session = useAppStore((s) => s.session);
  const logout = useAppStore((s) => s.logout);
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const notifications = useAppStore((s) => s.notifications);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const unread = session
    ? notifications.filter((n) => {
        if (session.kind === "staff") return !n.read && (n.kind === "system" || n.kind === "auction" || n.kind === "dispute" || n.kind === "payment");
        if (session.kind === "seller") return !n.read && (n.kind === "system" || n.kind === "auction" || n.kind === "dispute" || n.userId === session.id);
        return n.userId === session.id && !n.read;
      }).length
    : 0;

  const visibleNav = nav.filter((item) => {
    if (!item.permission) return true;
    const perms = Array.isArray(item.permission) ? item.permission : [item.permission];
    return perms.some((p) => hasPermission(actor, p));
  });

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const dark = theme === "dark";

  const sidebarInner = (mobile: boolean) => (
    <>
      <div className={cn("flex h-16 items-center gap-2.5 border-b px-4", dark ? "border-sidebar-border" : "border-border")}>
        <Link href={homeHref} className="flex items-center gap-2.5 overflow-hidden" aria-label={`${title} home`}>
          <LogoMark size={34} />
          {(!collapsed || mobile) && (
            <span className="flex flex-col leading-none">
              <span className={cn("font-display text-[16px] font-bold tracking-tight", dark ? "text-paper-50" : "text-ink-900")}>Darbar</span>
              <span className={cn("mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em]", dark ? "text-gold-400" : "text-gold-700")}>{title}</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 scroll-dark" aria-label={`${title} navigation`}>
        {visibleNav.map((item, idx) => {
          const prev = visibleNav[idx - 1];
          const showSection = item.section && (!prev || prev.section !== item.section);
          const active = isActive(item);
          const link = (
            <Link
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                dark
                  ? active ? "bg-sidebar-accent text-paper-50" : "text-sidebar-muted hover:bg-white/[0.05] hover:text-paper-100"
                  : active ? "bg-gold-50 text-gold-900" : "text-ink-600 hover:bg-paper-100 hover:text-ink-900",
                (collapsed && !mobile) && "justify-center px-0",
              )}
              aria-current={active ? "page" : undefined}
            >
              {active && (
                <span className={cn("absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-full", dark ? "bg-gold-500" : "bg-gold-600")} aria-hidden />
              )}
              <item.icon className={cn("size-[18px] shrink-0", active ? (dark ? "text-gold-400" : "text-gold-700") : dark ? "text-sidebar-muted group-hover:text-paper-100" : "text-ink-400 group-hover:text-ink-700")} />
              {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
              {(!collapsed || mobile) && item.badge !== undefined && item.badge !== 0 && (
                <span className={cn("tnum ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold", item.badge === "dot" ? "size-2 min-w-0 bg-[#c2281f] p-0" : dark ? "bg-gold-500 text-ink-950" : "bg-ink-900 text-paper-50")}>
                  {item.badge === "dot" ? "" : item.badge}
                </span>
              )}
            </Link>
          );
          return (
            <React.Fragment key={item.href}>
              {showSection && (!collapsed || mobile) && (
                <p className={cn("mt-5 mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] first:mt-0", dark ? "text-sidebar-muted/70" : "text-ink-400")}>{item.section}</p>
              )}
              {showSection && (collapsed && !mobile) && <div className={cn("my-3 h-px", dark ? "bg-sidebar-border" : "bg-border")} />}
              {(collapsed && !mobile) ? (
                <Tooltip content={item.label} side="right">{link}</Tooltip>
              ) : link}
            </React.Fragment>
          );
        })}
      </nav>

      {(!collapsed || mobile) && (
        <div className={cn("mx-3 mb-3 rounded-lg border p-3.5", dark ? "border-sidebar-border bg-white/[0.03]" : "border-border bg-paper-50")}>
          <p className={cn("text-[12px] font-semibold", dark ? "text-paper-100" : "text-ink-900")}>Frontend prototype</p>
          <p className={cn("mt-1 text-[11px] leading-relaxed", dark ? "text-sidebar-muted" : "text-ink-500")}>
            All data is dummy data stored in your browser. Switch roles from the floating demo pill.
          </p>
        </div>
      )}

      {!mobile && (
        <div className={cn("hidden border-t p-2.5 lg:block", dark ? "border-sidebar-border" : "border-border")}>
          <button
            onClick={toggleSidebar}
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-[12.5px] font-medium transition-colors cursor-pointer",
              dark ? "text-sidebar-muted hover:bg-white/[0.05] hover:text-paper-100" : "text-ink-500 hover:bg-paper-100 hover:text-ink-900",
              collapsed && "justify-center px-0",
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      )}
    </>
  );

  return (
    <div className="flex min-h-dvh bg-[#f6f3ed]">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-200 lg:flex print:hidden",
          collapsed ? "w-[68px]" : "w-[252px]",
          dark ? "border-sidebar-border bg-sidebar text-sidebar-foreground" : "border-border bg-white text-ink-900",
        )}
      >
        {sidebarInner(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className={cn("absolute inset-y-0 left-0 flex w-[min(86vw,300px)] flex-col shadow-lg animate-[fade-in_0.2s_ease]", dark ? "bg-sidebar text-sidebar-foreground" : "bg-white")}>
            <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-3 rounded-md p-1.5 text-ink-300 hover:bg-white/10 cursor-pointer" aria-label="Close navigation">
              <X className="size-4" />
            </button>
            {sidebarInner(true)}
          </div>
        </div>
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-white/95 px-4 backdrop-blur-md sm:px-6 print:hidden">
          <button onClick={() => setMobileOpen(true)} className="flex size-9 items-center justify-center rounded-md text-ink-600 hover:bg-paper-100 lg:hidden cursor-pointer" aria-label="Open navigation">
            <Menu className="size-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">{title}</p>
            <p className="truncate text-[13px] text-ink-600">Signed in as <span className="font-semibold text-ink-900">{actor.name}</span> · {actor.roleLabel}</p>
          </div>

          <Link href="/" className="hidden rounded-md border border-border px-3 py-1.5 text-[12.5px] font-medium text-ink-600 transition-colors hover:border-gold-400 hover:text-ink-900 sm:inline-flex">
            View marketplace
          </Link>

          <Link
            href={session?.kind === "staff" ? "/admin/notifications" : session?.kind === "seller" ? "/seller/notifications" : "/user/notifications"}
            className="relative flex size-9 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-paper-100"
            aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
          >
            <Bell className="size-[18px]" />
            {unread > 0 && (
              <span className="tnum absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c2281f] px-1 text-[9px] font-bold text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-full border border-border bg-white py-1 pr-2 pl-1 transition-colors hover:border-gold-400 cursor-pointer">
                <Avatar name={actor.name} hue={actor.hue} size="sm" />
                <span className="hidden max-w-[120px] truncate text-[13px] font-medium text-ink-800 sm:block">{actor.name}</span>
                <ChevronDown className="size-3.5 text-ink-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="normal-case tracking-normal">
                <span className="block text-[13px] font-semibold text-ink-900">{actor.name}</span>
                <span className="block text-[11px] font-normal text-ink-400">{accountLabel ?? actor.roleLabel}</span>
                <span className="block text-[11px] font-normal text-ink-400">{actor.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={session?.kind === "staff" ? "/admin/settings" : session?.kind === "seller" ? "/seller/profile" : "/user/profile"}>
                  {session?.kind === "bidder" ? "My profile" : "Account settings"}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild><Link href="/">Public marketplace</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => {
                  logout();
                  toast.success("Signed out");
                  router.push("/");
                }}
              >
                <LogOut /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
