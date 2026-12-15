"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Search, User as UserIcon, X, Gavel, Bell,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/shared/logo";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppStore } from "@/store/useAppStore";
import { useCurrentActor } from "@/hooks/useSession";
import { SITE } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/auctions?status=live", label: "Live Auctions", match: "/auctions?status=live" },
  { href: "/auctions?status=upcoming", label: "Upcoming", match: "/auctions?status=upcoming" },
  { href: "/categories", label: "Categories" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const actor = useCurrentActor();
  const session = useAppStore((s) => s.session);
  const logout = useAppStore((s) => s.logout);
  const watchlist = useAppStore((s) => s.watchlist);
  const notifications = useAppStore((s) => s.notifications);
  const auctions = useAppStore((s) => s.auctions);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const watchCount = session?.kind === "bidder" ? (watchlist[session.id] ?? []).length : 0;
  const unread = session
    ? notifications.filter((n) => {
        if (session.kind === "staff") return !n.read && (n.kind === "system" || n.kind === "auction" || n.kind === "dispute" || n.kind === "payment");
        if (session.kind === "seller") return !n.read && (n.kind === "system" || n.kind === "auction" || n.kind === "dispute" || n.userId === session.id);
        return n.userId === session.id && !n.read;
      }).length
    : 0;
  const liveCount = auctions.filter((a) => a.status === "live").length;

  const home = session?.kind === "staff" ? "/admin" : session?.kind === "seller" ? "/seller" : "/user";

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/auctions?q=${encodeURIComponent(q)}` : "/auctions");
    setSearchOpen(false);
  };

  const isActive = (href: string) => {
    const base = href.split("?")[0];
    if (base === "/") return pathname === "/";
    if (base === "/auctions") return pathname.startsWith("/auctions") || pathname.startsWith("/auction/");
    return pathname === base || pathname.startsWith(`${base}/`);
  };

  return (
    <header className="sticky top-0 z-40 print:hidden">
      {/* Announcement strip */}
      <div className="bg-ink-950 text-paper-100">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-4 text-[11px] sm:px-6 lg:px-8">
          <p className="flex items-center gap-2 truncate">
            <span className="inline-block size-1.5 animate-[pulse-dot_1.8s_ease-in-out_infinite] rounded-full bg-gold-400" />
            <span className="truncate font-medium tracking-wide">
              {liveCount} live auctions this week · Buyer&apos;s premium 12% incl. GST
            </span>
          </p>
          <div className="hidden items-center gap-5 text-ink-200 sm:flex">
            <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="transition-colors hover:text-gold-300">Concierge · {SITE.phone}</a>
            <Link href="/faq" className="transition-colors hover:text-gold-300">Help &amp; FAQs</Link>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-border/80 bg-paper-50/95 backdrop-blur-md supports-[backdrop-filter]:bg-paper-50/85">
        <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "relative rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                  isActive(link.href) ? "text-ink-950" : "text-ink-500 hover:text-ink-900",
                )}
              >
                {link.label}
                {isActive(link.href) && (
                  <span className="absolute inset-x-3 -bottom-[19px] h-[2px] bg-gold-500" aria-hidden />
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="flex size-9 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-paper-200 hover:text-ink-900 cursor-pointer"
              aria-label="Search auctions"
            >
              <Search className="size-[18px]" />
            </button>

            {session && session.kind === "bidder" && (
              <Link
                href="/user/watchlist"
                className="relative hidden size-9 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-paper-200 hover:text-ink-900 sm:flex"
                aria-label={`Watchlist (${watchCount})`}
              >
                <Heart className="size-[18px]" />
                {watchCount > 0 && (
                  <span className="absolute top-1 right-0.5 flex size-4 items-center justify-center rounded-full bg-gold-500 text-[9px] font-bold text-ink-950">
                    {watchCount}
                  </span>
                )}
              </Link>
            )}

            {session ? (
              <>
                <Link
                  href="/notifications"
                  className="relative flex size-9 items-center justify-center rounded-md text-ink-600 transition-colors hover:bg-paper-200 hover:text-ink-900"
                  aria-label="Notifications"
                >
                  <span className="relative">
                    <Bell className="size-[18px]" />
                    {unread > 0 && <span className="absolute -top-1 -right-1 size-2 rounded-full bg-[#c2281f]" />}
                  </span>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="ml-1 flex items-center gap-2 rounded-full border border-border bg-white py-1 pr-2 pl-1 transition-colors hover:border-gold-400 cursor-pointer">
                      <Avatar name={actor.name} hue={actor.hue} size="sm" />
                      <span className="hidden max-w-[110px] truncate text-[13px] font-medium text-ink-800 sm:block">{actor.name.split(" ")[0]}</span>
                      <ChevronDown className="size-3.5 text-ink-400" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60">
                    <DropdownMenuLabel className="normal-case tracking-normal">
                      <span className="block text-[13px] font-semibold text-ink-900">{actor.name}</span>
                      <span className="block text-[11px] font-normal text-ink-400">{actor.roleLabel}</span>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild><Link href={home}><LayoutDashboard /> Dashboard</Link></DropdownMenuItem>
                    {session.kind === "bidder" && (
                      <>
                        <DropdownMenuItem asChild><Link href="/user/bids"><Gavel /> My Bids</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild><Link href="/user/watchlist"><Heart /> Watchlist</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild><Link href="/user/profile"><UserIcon /> My Profile</Link></DropdownMenuItem>
                      </>
                    )}
                    {session.kind === "seller" && (
                      <>
                        <DropdownMenuItem asChild><Link href="/seller/auctions"><Gavel /> My Auctions</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild><Link href="/seller/earnings"><LayoutDashboard /> Sales &amp; Earnings</Link></DropdownMenuItem>
                      </>
                    )}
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
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild variant="default" size="sm" className="hidden sm:inline-flex">
                  <Link href="/register">Register</Link>
                </Button>
              </>
            )}

            <button
              onClick={() => setMobileOpen(true)}
              className="flex size-9 items-center justify-center rounded-md text-ink-700 transition-colors hover:bg-paper-200 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>

        {/* Search drawer */}
        {searchOpen && (
          <div className="border-t border-border/70 bg-paper-50 animate-[fade-in_0.15s_ease]">
            <form onSubmit={submitSearch} className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:px-6 lg:px-8">
              <Search className="size-4 shrink-0 text-ink-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search lots — “emerald ring”, “chronograph”, “Mewar”…"
                className="h-9 flex-1 bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400"
                aria-label="Search auctions"
              />
              <Button type="submit" size="sm">Search</Button>
              <button type="button" onClick={() => setSearchOpen(false)} className="rounded-md p-1.5 text-ink-400 hover:bg-paper-200 cursor-pointer" aria-label="Close search">
                <X className="size-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className="absolute top-0 right-0 flex h-full w-[min(86vw,360px)] flex-col bg-paper-50 shadow-lg animate-[fade-in_0.2s_ease]">
            <div className="flex h-[70px] items-center justify-between border-b border-border px-5">
              <Logo compact={false} />
              <button onClick={() => setMobileOpen(false)} className="rounded-md p-2 text-ink-600 hover:bg-paper-200 cursor-pointer" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto scroll-thin px-5 py-5">
              <form onSubmit={submitSearch} className="relative mb-5">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search lots…"
                  className="h-10 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm outline-none focus:border-gold-500"
                />
              </form>
              <nav className="flex flex-col" aria-label="Mobile">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className={cn(
                      "flex items-center justify-between border-b border-border/60 py-3.5 text-[15px] font-medium",
                      isActive(link.href) ? "text-gold-700" : "text-ink-800",
                    )}
                  >
                    {link.label}
                    <span className="text-ink-300">→</span>
                  </Link>
                ))}
              </nav>
              <div className="mt-6 grid gap-2">
                {session ? (
                  <>
                    <Button asChild size="lg"><Link href={home}>Open {session.kind === "staff" ? "admin" : session.kind} dashboard</Link></Button>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                        toast.success("Signed out");
                        router.push("/");
                      }}
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild size="lg"><Link href="/register">Create an account</Link></Button>
                    <Button asChild variant="outline" size="lg"><Link href="/login">Login</Link></Button>
                  </>
                )}
              </div>
              <p className="mt-8 text-xs leading-relaxed text-ink-400">
                Concierge — {SITE.phone}
                <br />
                {SITE.email}
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------
export function SiteFooter() {
  const [email, setEmail] = React.useState("");
  const subscribe = useAppStore((s) => s.subscribeNewsletter);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink-950 text-ink-200 print:hidden">
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo dark />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-ink-300">
              A modern Indian auction house for art, jewellery, watches, antiques, collectibles, vehicles and industrial
              assets — curated sales, transparent bidding, secure settlement.
            </p>
            <div className="mt-5 space-y-1.5 text-[13px] text-ink-300">
              <p>{SITE.address}</p>
              <p>
                <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="hover:text-gold-300">{SITE.phone}</a> · {SITE.hours}
              </p>
              <p><a href={`mailto:${SITE.email}`} className="hover:text-gold-300">{SITE.email}</a></p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <p className="eyebrow text-gold-400">Explore</p>
              <ul className="mt-4 space-y-2.5 text-[13px]">
                <li><Link href="/auctions?status=live" className="text-ink-200 transition-colors hover:text-gold-300">Live Auctions</Link></li>
                <li><Link href="/auctions?status=upcoming" className="text-ink-200 transition-colors hover:text-gold-300">Upcoming Auctions</Link></li>
                <li><Link href="/auctions?status=ended" className="text-ink-200 transition-colors hover:text-gold-300">Past Results</Link></li>
                <li><Link href="/categories" className="text-ink-200 transition-colors hover:text-gold-300">Categories</Link></li>
                <li><Link href="/how-it-works" className="text-ink-200 transition-colors hover:text-gold-300">How It Works</Link></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow text-gold-400">House</p>
              <ul className="mt-4 space-y-2.5 text-[13px]">
                <li><Link href="/about" className="text-ink-200 transition-colors hover:text-gold-300">About Us</Link></li>
                <li><Link href="/contact" className="text-ink-200 transition-colors hover:text-gold-300">Contact &amp; Consignments</Link></li>
                <li><Link href="/faq" className="text-ink-200 transition-colors hover:text-gold-300">FAQs</Link></li>
                <li><Link href="/terms" className="text-ink-200 transition-colors hover:text-gold-300">Terms &amp; Conditions</Link></li>
                <li><Link href="/privacy" className="text-ink-200 transition-colors hover:text-gold-300">Privacy Policy</Link></li>
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="eyebrow text-gold-400">The Catalogue Letter</p>
              <p className="mt-4 text-[13px] leading-relaxed text-ink-300">
                Sale previews and highlights, sent a few days before each auction closes.
              </p>
              <form
                className="mt-4 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const res = subscribe(email);
                  if (res.ok) {
                    toast.success(res.message);
                    setEmail("");
                  } else toast.error(res.message);
                }}
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email address"
                  className="h-9 min-w-0 flex-1 rounded-md border border-white/15 bg-white/5 px-3 text-[13px] text-paper-50 outline-none placeholder:text-ink-400 focus:border-gold-500"
                  required
                />
                <Button type="submit" size="sm" variant="gold">Join</Button>
              </form>
              <p className="mt-2 text-[11px] text-ink-400">No spam. Unsubscribe any time.</p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-[12px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.name} Pvt. Ltd. · GSTIN {SITE.gstin} · All lots are sold subject to our Conditions of Sale.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>UPI</span><span>VISA</span><span>Mastercard</span><span>RuPay</span><span>NEFT</span><span>Net Banking</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
