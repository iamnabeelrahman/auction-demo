import type { DemoIdentity, Role } from "@/types";

export const SITE = {
  name: "Darbar Auctions",
  shortName: "Darbar",
  monogram: "D",
  tagline: "India's house for considered collecting",
  description:
    "Darbar Auctions is a premium online auction house for art, jewellery, watches, antiques, collectibles, vehicles and industrial assets — curated sales, transparent bidding, secure settlement.",
  email: "concierge@darbarauctions.in",
  phone: "+91 22 4890 1200",
  address: "The Arcade, 12 Kalaghoda Lane, Fort, Mumbai 400001",
  hours: "Mon – Sat · 10:00 AM – 7:00 PM IST",
  gstin: "27AAECD4821K1Z9",
  socials: [
    { label: "Instagram", href: "#" },
    { label: "LinkedIn", href: "#" },
    { label: "YouTube", href: "#" },
  ],
} as const;

export const STORAGE_KEY = "darbar-auctions-state-v1";

export const DEMO_PASSWORD_HINT = "demo1234";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  auction_manager: "Auction Manager",
  seller: "Seller / Auctioneer",
  bidder: "Registered Bidder",
};

// ---------------------------------------------------------------------------
// Permission catalogue — grouped for the Roles & Permissions matrix
// ---------------------------------------------------------------------------
export interface PermissionDef {
  key: string;
  label: string;
  description: string;
  group: string;
}

export const PERMISSION_GROUPS: { id: string; label: string }[] = [
  { id: "users", label: "Users" },
  { id: "auctions", label: "Auctions" },
  { id: "bids", label: "Bids" },
  { id: "payments", label: "Payments" },
  { id: "sellers", label: "Sellers" },
  { id: "reports", label: "Reports" },
  { id: "cms", label: "CMS" },
  { id: "settings", label: "Settings" },
];

export const PERMISSIONS: PermissionDef[] = [
  { key: "users.view", label: "View users", description: "Browse the user directory and profiles", group: "users" },
  { key: "users.edit", label: "Edit users", description: "Update user profile details", group: "users" },
  { key: "users.suspend", label: "Suspend / reactivate", description: "Change a user's account status", group: "users" },

  { key: "auctions.view", label: "View auctions", description: "Browse all auctions and results", group: "auctions" },
  { key: "auctions.create", label: "Create auctions", description: "Create new auction lots", group: "auctions" },
  { key: "auctions.edit", label: "Edit auctions", description: "Modify lots, schedules and estimates", group: "auctions" },
  { key: "auctions.publish", label: "Publish / pause / cancel", description: "Control auction lifecycle", group: "auctions" },
  { key: "auctions.close", label: "Close & settle", description: "End auctions and declare results", group: "auctions" },

  { key: "bids.view", label: "View bids", description: "Inspect the bid ledger", group: "bids" },
  { key: "bids.manage", label: "Manage bids", description: "Invalidate or retract bids", group: "bids" },
  { key: "bids.export", label: "Export bids", description: "Download bid ledger as CSV", group: "bids" },

  { key: "payments.view", label: "View transactions", description: "Review payments and payouts", group: "payments" },
  { key: "payments.refund", label: "Issue refunds", description: "Refund a buyer transaction", group: "payments" },
  { key: "payments.payout", label: "Release payouts", description: "Approve seller settlements", group: "payments" },

  { key: "sellers.view", label: "View sellers", description: "Browse seller accounts", group: "sellers" },
  { key: "sellers.approve", label: "Approve / reject sellers", description: "Verify seller applications", group: "sellers" },
  { key: "sellers.edit", label: "Edit sellers", description: "Update commission and profile details", group: "sellers" },

  { key: "reports.view", label: "View analytics", description: "Open reports and dashboards", group: "reports" },
  { key: "reports.export", label: "Export reports", description: "Download CSV report extracts", group: "reports" },

  { key: "cms.view", label: "View CMS", description: "Browse content modules", group: "cms" },
  { key: "cms.edit", label: "Edit content", description: "Edit banners, pages, FAQs", group: "cms" },
  { key: "cms.publish", label: "Publish content", description: "Make homepage & page changes live", group: "cms" },

  { key: "settings.view", label: "View settings", description: "Open platform configuration", group: "settings" },
  { key: "settings.edit", label: "Edit settings", description: "Change platform configuration", group: "settings" },
  { key: "roles.manage", label: "Manage roles", description: "Create roles and assign permissions", group: "settings" },
  { key: "admins.manage", label: "Manage admins", description: "Create and edit staff accounts", group: "settings" },
  { key: "audit.view", label: "View audit logs", description: "Read the platform activity trail", group: "settings" },
];

export const ALL_PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

// ---------------------------------------------------------------------------
// Demo identities for the role selector
// ---------------------------------------------------------------------------
export const DEMO_IDENTITIES: DemoIdentity[] = [
  {
    key: "super_admin",
    label: "Super Admin",
    name: "Rajeev Menon",
    email: "admin@auctiondemo.com",
    role: "super_admin",
    roleLabel: "Super Admin",
    blurb: "Full control — every module, role and setting.",
    session: { kind: "staff", id: "staff-001" },
    home: "/admin",
  },
  {
    key: "admin",
    label: "Admin",
    name: "Neha Kulkarni",
    email: "manager@auctiondemo.com",
    role: "admin",
    roleLabel: "Admin · Operations",
    blurb: "Day-to-day operations — users, auctions, payments, CMS.",
    session: { kind: "staff", id: "staff-002" },
    home: "/admin",
  },
  {
    key: "auction_manager",
    label: "Auction Manager",
    name: "Meher Kaul",
    email: "curator@auctiondemo.com",
    role: "auction_manager",
    roleLabel: "Auction Manager",
    blurb: "Cataloguing, lots, bids and results.",
    session: { kind: "staff", id: "staff-003" },
    home: "/admin",
  },
  {
    key: "seller",
    label: "Seller / Auctioneer",
    name: "Rajendra Shekhawat",
    email: "seller@auctiondemo.com",
    role: "seller",
    roleLabel: "Seller · Jaipur Heritage Gallery",
    blurb: "List products, request auctions, track earnings.",
    session: { kind: "seller", id: "seller-001" },
    home: "/seller",
  },
  {
    key: "bidder",
    label: "Registered User",
    name: "Aarav Mehta",
    email: "user@auctiondemo.com",
    role: "bidder",
    roleLabel: "Registered Bidder",
    blurb: "Bid, watch lots, win and settle purchases.",
    session: { kind: "bidder", id: "user-001" },
    home: "/user",
  },
];

export const DEMO_ACCOUNTS_SHORT = [
  { email: "admin@auctiondemo.com", password: DEMO_PASSWORD_HINT, role: "Super Admin" },
  { email: "manager@auctiondemo.com", password: DEMO_PASSWORD_HINT, role: "Admin" },
  { email: "curator@auctiondemo.com", password: DEMO_PASSWORD_HINT, role: "Auction Manager" },
  { email: "seller@auctiondemo.com", password: DEMO_PASSWORD_HINT, role: "Seller / Auctioneer" },
  { email: "user@auctiondemo.com", password: DEMO_PASSWORD_HINT, role: "Registered User" },
];

// ---------------------------------------------------------------------------
// Bid increments helper (shared)
// ---------------------------------------------------------------------------
export function suggestedIncrement(amount: number): number {
  if (amount < 10000) return 500;
  if (amount < 50000) return 1000;
  if (amount < 100000) return 2500;
  if (amount < 500000) return 10000;
  if (amount < 2000000) return 25000;
  if (amount < 10000000) return 50000;
  return 100000;
}

export const BUYER_PREMIUM_PCT = 12; // percent, inclusive of GST (demo)
export const DEFAULT_COMMISSION_PCT = 8;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan",
  "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export const POPULAR_CITIES = [
  "Mumbai", "New Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad", "Jaipur",
  "Lucknow", "Chandigarh", "Kochi", "Indore", "Goa", "Amritsar", "Nagpur",
];
