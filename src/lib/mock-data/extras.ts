import type {
  Announcement, AppNotification, Auction, AuditLog, Bid, CmsBanner, CmsPage, CmsState, Dispute, Faq, HomeSection,
  Order, PlatformSettings, Product, RoleDef, SupportTicket, Transaction,
} from "@/types";
import { ALL_PERMISSION_KEYS } from "@/lib/constants";
import { hashString, seededRandom, uid } from "@/lib/utils";
import { SELLERS, STAFF, USERS } from "./people";

const D = 24 * 3600_000;
const H = 3600_000;

// ---------------------------------------------------------------------------
// Roles & permissions
// ---------------------------------------------------------------------------
export const ROLES: RoleDef[] = [
  { id: "role-super-admin", name: "Super Admin", description: "Unrestricted access to every module, including roles and platform settings.", system: true, permissions: [...ALL_PERMISSION_KEYS] },
  {
    id: "role-admin", name: "Admin", description: "Runs daily operations: users, sellers, auctions, payments and content. No role or settings changes.", system: true,
    permissions: ALL_PERMISSION_KEYS.filter((k) => !["roles.manage", "admins.manage", "settings.edit", "payments.refund"].includes(k)),
  },
  {
    id: "role-auction-manager", name: "Auction Manager", description: "Cataloguing and sale management: lots, bids, results and reports.", system: true,
    permissions: ["auctions.view", "auctions.create", "auctions.edit", "auctions.publish", "auctions.close", "bids.view", "bids.manage", "bids.export", "reports.view", "cms.view", "sellers.view", "users.view"],
  },
  {
    id: "role-finance", name: "Finance Officer", description: "Payments, payouts, refunds and financial reporting.", system: false,
    permissions: ["payments.view", "payments.refund", "payments.payout", "reports.view", "reports.export", "auctions.view", "bids.view", "users.view", "sellers.view", "audit.view"],
  },
  {
    id: "role-content", name: "Content Editor", description: "Homepage, CMS pages, FAQs and announcements.", system: false,
    permissions: ["cms.view", "cms.edit", "cms.publish", "reports.view", "auctions.view"],
  },
];

// ---------------------------------------------------------------------------
// Seed helper: build everything that depends on auctions/bids
// ---------------------------------------------------------------------------
export interface ExtrasSeed {
  transactions: Transaction[];
  orders: Order[];
  disputes: Dispute[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  products: Product[];
  cms: CmsState;
  settings: PlatformSettings;
  tickets: SupportTicket[];
  activity: { id: string; kind: "bid" | "user" | "auction" | "payment" | "seller" | "system"; message: string; at: string }[];
}

const txMethodByIndex = ["UPI", "NEFT", "Card", "Net Banking"] as const;

export function buildExtras(auctions: Auction[], bids: Bid[], now: number): ExtrasSeed {
  const sold = auctions.filter((a) => a.status === "ended" && a.outcome === "sold");
  const userMap = new Map(USERS.map((u) => [u.id, u]));
  const sellerMap = new Map(SELLERS.map((s) => [s.id, s]));

  // ---------------- Orders & transactions for sold lots ----------------
  const transactions: Transaction[] = [];
  const orders: Order[] = [];
  let txSeq = 1;
  let ordSeq = 1;

  // Deterministic payment behaviour: some pending, some completed
  const pendingOrderIds = new Set(["collectibles-globe", "furniture-desk", "electronics-audio"]); // user-001 has pending payments
  const shippedIds = new Set(["antiques-urn", "furniture-piano", "jewellery-ring-solitaire", "collectibles-pocketwatch"]);
  const deliveredIds = new Set(["electro" /*placeholder*/]);

  for (const a of sold) {
    if (!a.winnerId || !a.winningBid) continue;
    const winner = userMap.get(a.winnerId);
    const seller = sellerMap.get(a.sellerId);
    if (!winner || !seller) continue;
    const premium = Math.round(a.winningBid * 0.12);
    const total = a.winningBid + premium;
    const soldAt = new Date(a.endAt).getTime();
    const rnd = seededRandom(hashString(a.id + ":order"));
    const isPending = pendingOrderIds.has(a.id);
    const paidAt = soldAt + (2 + rnd() * 20) * H;
    const isShipped = shippedIds.has(a.id);
    const isDelivered = !isPending && !isShipped && rnd() > 0.45;

    let orderStatus: Order["status"] = "paid";
    if (isPending) orderStatus = "pending_payment";
    else if (isShipped) orderStatus = "shipped";
    else if (isDelivered) orderStatus = "delivered";
    else orderStatus = "processing";

    const orderId = `ord-${String(ordSeq++).padStart(4, "0")}`;
    const timeline: Order["timeline"] = [
      { label: "Auction closed — you won", at: new Date(soldAt).toISOString() },
    ];
    if (!isPending) {
      timeline.push({ label: "Payment received", at: new Date(paidAt).toISOString() });
      timeline.push({ label: "Seller notified for dispatch", at: new Date(paidAt + 4 * H).toISOString() });
      if (isShipped || isDelivered) timeline.push({ label: "Dispatched — tracking shared", at: new Date(paidAt + 2 * D).toISOString() });
      if (isDelivered) timeline.push({ label: "Delivered and signed for", at: new Date(paidAt + 5 * D).toISOString() });
    }
    orders.push({
      id: orderId,
      ref: `ORD-${2500 + ordSeq}`,
      auctionId: a.id,
      auctionTitle: a.title,
      auctionImage: a.images[0],
      buyerId: a.winnerId,
      buyerName: winner.name,
      sellerId: a.sellerId,
      sellerName: seller.name,
      amount: total,
      buyerPremium: premium,
      status: orderStatus,
      createdAt: new Date(soldAt + 10 * 60 * 1000).toISOString(),
      shippingAddress: winner.address ?? `${winner.city}, ${winner.state}`,
      trackingId: isShipped || isDelivered ? `DARX${Math.floor(10000000 + rnd() * 89999999)}IN` : undefined,
      timeline: timeline.map((t) => ({ ...t, at: t.at > new Date(now).toISOString() ? new Date(now - 3600_000).toISOString() : t.at })),
    });

    // Buyer payment transaction
    transactions.push({
      id: `txn-${String(txSeq++).padStart(5, "0")}`,
      ref: `TXN${900000 + txSeq}`,
      userId: winner.id,
      userName: winner.name,
      auctionId: a.id,
      auctionTitle: a.title,
      amount: total,
      method: txMethodByIndex[Math.floor(rnd() * txMethodByIndex.length)],
      status: isPending ? "pending" : "completed",
      type: "Auction Purchase",
      date: new Date(isPending ? soldAt + 20 * 60 * 1000 : paidAt).toISOString(),
      note: isPending ? "Awaiting buyer payment within 7-day window" : `Hammer ${a.winningBid.toLocaleString("en-IN")} + 12% buyer premium`,
    });

    // Commission transaction once paid
    if (!isPending) {
      const commission = Math.round((a.winningBid * seller.commissionRate) / 100);
      transactions.push({
        id: `txn-${String(txSeq++).padStart(5, "0")}`,
        ref: `TXN${900000 + txSeq}`,
        userId: seller.id,
        userName: seller.name,
        auctionId: a.id,
        auctionTitle: a.title,
        amount: -commission,
        method: "NEFT",
        status: "completed",
        type: "Commission",
        date: new Date(paidAt + 3 * H).toISOString(),
        note: `Platform commission @ ${seller.commissionRate}% on hammer price`,
      });
    }
  }

  // Add a handful of standalone transactions (deposits, payouts, refunds, premium charges)
  const extraTx: Omit<Transaction, "id" | "ref">[] = [
    { userId: "user-001", userName: "Aarav Mehta", amount: 100000, method: "UPI", status: "completed", type: "Security Deposit", date: new Date(now - 26 * D).toISOString(), note: "Bidding deposit — refundable" },
    { userId: "seller-001", userName: "Jaipur Heritage Gallery", amount: 312000, method: "NEFT", status: "completed", type: "Seller Payout", date: new Date(now - 9 * D).toISOString(), note: "Settlement batch — Dec W2" },
    { userId: "seller-002", userName: "Mumbai Timepieces Co.", amount: 148500, method: "NEFT", status: "pending", type: "Seller Payout", date: new Date(now - 2 * D).toISOString(), note: "Settlement batch — Jan W2 (on hold for KYC re-check)" },
    { userId: "user-003", userName: "Rohan Khosla", amount: 28600, method: "Card", status: "refunded", type: "Refund", date: new Date(now - 15 * D).toISOString(), note: "Duplicate bidder pre-authorisation reversed" },
    { userId: "user-006", userName: "Sneha Iyer", amount: 13440, method: "UPI", status: "completed", type: "Buyer Premium", date: new Date(now - 1 * D).toISOString(), note: "Buyer premium on lot DAR-2439" },
    { userId: "user-002", userName: "Priya Raghavan", amount: 62400, method: "Net Banking", status: "pending", type: "Auction Purchase", date: new Date(now - 4 * H).toISOString(), auctionId: "collectibles-globe", auctionTitle: "Terrestrial Library Globe, London, 1824", note: "Balance payment reminder sent" },
    { userId: "seller-006", userName: "Classic Motorworks", amount: 587500, method: "NEFT", status: "completed", type: "Seller Payout", date: new Date(now - 20 * D).toISOString(), note: "Settlement for Roadster — DAR-2432" },
    { userId: "user-009", userName: "Devansh Shah", amount: 184000, method: "UPI", status: "failed", type: "Auction Purchase", date: new Date(now - 3 * D).toISOString(), note: "Bank declined — UPI mandate expired" },
    { userId: "seller-005", userName: "Deccan Antiquities", amount: 45600, method: "NEFT", status: "pending", type: "Seller Payout", date: new Date(now - 1 * D).toISOString(), note: "Settlement batch — Jan W2" },
    { userId: "user-012", userName: "Tara Kulkarni", amount: 50000, method: "UPI", status: "completed", type: "Security Deposit", date: new Date(now - 12 * D).toISOString(), note: "Bidding deposit — refundable" },
  ];
  for (const t of extraTx) {
    transactions.push({ ...t, id: `txn-${String(txSeq++).padStart(5, "0")}`, ref: `TXN${900000 + txSeq}` });
  }
  transactions.sort((a, b) => +new Date(b.date) - +new Date(a.date));

  // ---------------- Disputes ----------------
  const disputes: Dispute[] = [
    {
      id: "dsp-001", ref: "DSP-3201", auctionId: "furniture-piano", auctionTitle: "Concert Grand Piano, 1928 — Fully Restored",
      raisedById: "user-003", raisedByName: "Rohan Khosla", againstId: "seller-009", againstName: "Sahni Furniture Arcade",
      category: "Item Not as Described", subject: "Action regulation differs from the condition report",
      description: "The piano arrived well packed, but the action is heavier than described in the condition report and two dampers are sluggish. Requesting a technician visit or a partial refund of the restoration cost.",
      status: "under_review", priority: "high", createdAt: new Date(now - 3 * D).toISOString(),
      notes: [
        { author: "Neha Kulkarni (Admin)", note: "Seller notified; requested independent technician assessment within 48 hours.", at: new Date(now - 2 * D).toISOString() },
        { author: "Sahni Furniture Arcade", note: "Happy to arrange a technician. Restoration invoice and regulation sheet attached.", at: new Date(now - 1 * D).toISOString() },
      ],
    },
    {
      id: "dsp-002", ref: "DSP-3198", auctionId: "electronics-radio", auctionTitle: "Valve Radio Receiver, 1946 — Working",
      raisedById: "user-022", raisedByName: "Aisha Sheikh", againstId: "seller-007", againstName: "Bengal Collectors' Cabinet",
      category: "Non-Delivery", subject: "Courier shows delivered but item not received",
      description: "Tracking shows delivered to my building reception but no parcel was handed over. Requesting an investigation and replacement or refund.",
      status: "open", priority: "medium", createdAt: new Date(now - 1 * D - 4 * H).toISOString(), notes: [],
    },
    {
      id: "dsp-003", ref: "DSP-3190", auctionId: "collectibles-globe", auctionTitle: "Terrestrial Library Globe, London, 1824",
      raisedById: "user-002", raisedByName: "Priya Raghavan", againstId: "seller-007", againstName: "Bengal Collectors' Cabinet",
      category: "Bidding", subject: "Question on automatic bid extension at close",
      description: "My maximum bid was placed at 10 seconds to close, but the auction extended by two minutes. Requesting clarification of the anti-sniping rule.",
      status: "resolved", priority: "low", createdAt: new Date(now - 8 * D).toISOString(),
      notes: [
        { author: "Meher Kaul (Auction Manager)", note: "Anti-sniping window of 2 minutes applied as per Conditions of Sale clause 7.2. Extension was correct.", at: new Date(now - 7 * D).toISOString() },
      ],
      resolution: "Clarified the anti-sniping policy to the bidder. No irregularity found; bid stands.", resolvedAt: new Date(now - 7 * D).toISOString(),
    },
    {
      id: "dsp-004", ref: "DSP-3186", auctionId: "electronics-audio", auctionTitle: "Studio Monitor Loudspeaker Pair, 1976",
      raisedById: "user-009", raisedByName: "Devansh Shah", againstId: "seller-007", againstName: "Bengal Collectors' Cabinet",
      category: "Payment", subject: "UPI payment failed but amount debited",
      description: "The UPI mandate showed failed on the checkout page but my bank statement shows a debit of ₹2,05,000. Requesting a status check.",
      status: "escalated", priority: "high", createdAt: new Date(now - 2 * D - 6 * H).toISOString(),
      notes: [
        { author: "Divya Iyer (Admin)", note: "Escalated to payments desk; bank reference shared with acquirer for reversal.", at: new Date(now - 1 * D).toISOString() },
      ],
    },
    {
      id: "dsp-005", ref: "DSP-3179", auctionId: "antiques-urn", auctionTitle: "Engraved Brass Vessel, Bidri Work, c. 1880",
      raisedById: "user-011", raisedByName: "Vivaan Singhania", againstId: "seller-005", againstName: "Deccan Antiquities",
      category: "Other", subject: "Request for a provenance letter on letterhead",
      description: "The lot was lovely, but I need a signed provenance letter on the seller's letterhead for my insurer.",
      status: "resolved", priority: "low", createdAt: new Date(now - 12 * D).toISOString(),
      notes: [
        { author: "Deccan Antiquities", note: "Provenance letter couriered and emailed on 4th.", at: new Date(now - 10 * D).toISOString() },
      ],
      resolution: "Seller issued the provenance letter. Dispute closed.", resolvedAt: new Date(now - 9 * D).toISOString(),
    },
    {
      id: "dsp-006", ref: "DSP-3175", auctionId: "jewellery-pendant", auctionTitle: "Pavé Diamond Pendant with Chain, 18k",
      raisedById: "user-016", raisedByName: "Zoya Khan", againstId: "seller-003", againstName: "Chennai Gems & Jewels",
      category: "Item Not as Described", subject: "Chain length shorter than listed",
      description: "Listed as 45 cm chain; measured 41 cm. Looking for a replacement chain or partial refund.",
      status: "rejected", priority: "low", createdAt: new Date(now - 18 * D).toISOString(),
      notes: [
        { author: "Neha Kulkarni (Admin)", note: "Auction ended unsold; no sale concluded. Seller measurement sheet shows 41 cm + clasp = 45 cm total length. No order exists.", at: new Date(now - 16 * D).toISOString() },
      ],
      resolution: "No contract of sale — lot remained unsold. Complaint closed with explanation.", resolvedAt: new Date(now - 16 * D).toISOString(),
    },
  ];

  // ---------------- Notifications for user-001 (demo bidder) ----------------
  const notifications: AppNotification[] = [
    { id: "ntf-001", userId: "user-001", kind: "outbid", title: "You have been outbid", message: "Another bidder placed ₹21,40,000 on Bridal Kundan & Uncut Diamond Necklace Set. Your bid of ₹20,90,000 is no longer leading.", createdAt: new Date(now - 36 * 60_000).toISOString(), read: false, link: "/auction/jewellery-kundan-necklace" },
    { id: "ntf-002", userId: "user-001", kind: "ending", title: "Watched auction ending soon", message: "Steel & Gold-Tone Chronograph, Ref. 26331 closes in under 3 hours. You are currently the leading bidder.", createdAt: new Date(now - 2 * H).toISOString(), read: false, link: "/auction/watch-royal-oak" },
    { id: "ntf-003", userId: "user-001", kind: "won", title: "Congratulations — you won a lot", message: "You won 18k Gold Lever-Escapement Pocket Watch, 1912 for ₹3,85,000. Complete payment to arrange delivery.", createdAt: new Date(now - 2 * D).toISOString(), read: false, link: "/user/won" },
    { id: "ntf-004", userId: "user-001", kind: "payment", title: "Payment pending", message: "Two won lots await checkout — Terrestrial Library Globe and Roll-Top Writing Bureau. Complete payment within 7 days of close.", createdAt: new Date(now - 4 * D).toISOString(), read: false, link: "/user/won" },
    { id: "ntf-005", userId: "user-001", kind: "ending", title: "Watched auction ending soon", message: "Emerald-Cut Colombian Emerald Ring ends in 8 hours. You are the leading bidder at ₹24,50,000.", createdAt: new Date(now - 5 * H).toISOString(), read: true, link: "/auction/jewellery-emerald-ring" },
    { id: "ntf-006", userId: "user-001", kind: "outbid", title: "You have been outbid", message: "You were outbid on Vintage 'Panda' Dial Chronograph — current bid ₹3,90,000.", createdAt: new Date(now - 1 * D - 3 * H).toISOString(), read: true, link: "/auction/watch-chronograph-vintage" },
    { id: "ntf-007", userId: "user-001", kind: "auction", title: "New auction from a seller you follow", message: "Mumbai Timepieces Co. has listed 3 new lots in Watches, including a steel diver with full set.", createdAt: new Date(now - 2 * D - 2 * H).toISOString(), read: true, link: "/auction/watch-diver-steel" },
    { id: "ntf-008", userId: "user-001", kind: "payment", title: "Payment received", message: "We received ₹3,85,000 for lot DAR-2415 (18k Gold Lever-Escapement Pocket Watch, 1912). Thank you.", createdAt: new Date(now - 12 * H).toISOString(), read: true, link: "/user/payments" },
    { id: "ntf-009", userId: "user-001", kind: "system", title: "Your bidder verification is complete", message: "KYC verification approved. Your bidding limit has been raised to ₹2,00,00,000 per sale.", createdAt: new Date(now - 14 * D).toISOString(), read: true, link: "/user/profile" },
    { id: "ntf-010", userId: "user-001", kind: "won", title: "Congratulations — you won a lot", message: "You won Carved Marble Portrait Bust, Italian School for ₹6,40,000. Payment received; dispatch notified.", createdAt: new Date(now - 8 * D).toISOString(), read: true, link: "/user/won" },
  ];

  // A few notifications for other users (for realism in admin if needed)
  for (const u of USERS.slice(1, 8)) {
    notifications.push({
      id: `ntf-${u.id.slice(-3)}-a`, userId: u.id, kind: "auction", title: "New lots in your favourite category", message: "Fresh lots have been added this week. Explore before the next sale closes.", createdAt: new Date(now - 1 * D - hashString(u.id) % 10 * H).toISOString(), read: true, link: "/auctions",
    });
  }

  // ---------------- Audit logs ----------------
  const auditLogs: AuditLog[] = [
    { id: "aud-001", actorId: "staff-001", actorName: "Rajeev Menon", role: "Super Admin", action: "Updated platform settings — buyer premium to 12%", module: "Settings", at: new Date(now - 2 * H).toISOString(), ip: "103.21.58.14", target: "platform-settings" },
    { id: "aud-002", actorId: "staff-002", actorName: "Neha Kulkarni", role: "Admin", action: "Suspended user Ananya Bose for repeated non-payment", module: "Users", at: new Date(now - 5 * H).toISOString(), ip: "49.36.180.22", target: "user-010" },
    { id: "aud-003", actorId: "staff-003", actorName: "Meher Kaul", role: "Auction Manager", action: "Published auction DAR-2426 — Steel & Gold-Tone Chronograph", module: "Auctions", at: new Date(now - 7 * H).toISOString(), ip: "103.21.58.31", target: "watch-royal-oak" },
    { id: "aud-004", actorId: "staff-002", actorName: "Neha Kulkarni", role: "Admin", action: "Approved seller application — Marudhar Silver & Brass", module: "Sellers", at: new Date(now - 1 * D).toISOString(), ip: "49.36.180.22", target: "seller-011" },
    { id: "aud-005", actorId: "staff-001", actorName: "Rajeev Menon", role: "Super Admin", action: "Created role Finance Officer and assigned 10 permissions", module: "Roles & Permissions", at: new Date(now - 1 * D - 3 * H).toISOString(), ip: "103.21.58.14", target: "role-finance" },
    { id: "aud-006", actorId: "staff-005", actorName: "Divya Iyer", role: "Admin", action: "Marked transaction TXN900124 as refunded — duplicate pre-authorisation", module: "Payments", at: new Date(now - 2 * D).toISOString(), ip: "152.58.44.9", target: "txn-00018" },
    { id: "aud-007", actorId: "staff-003", actorName: "Meher Kaul", role: "Auction Manager", action: "Paused auction DAR-2445 pending reserve revision", module: "Auctions", at: new Date(now - 2 * D - 1 * H).toISOString(), ip: "103.21.58.31", target: "industrial-compressor" },
    { id: "aud-008", actorId: "staff-004", actorName: "Arjun Sethi", role: "Auction Manager", action: "Approved auction request AR-2011 — Marudhar Silver", module: "Auction Requests", at: new Date(now - 2 * D - 4 * H).toISOString(), ip: "117.196.24.71", target: "req-001" },
    { id: "aud-009", actorId: "staff-002", actorName: "Neha Kulkarni", role: "Admin", action: "Rejected seller application — Royal Antique Traders (incomplete provenance)", module: "Sellers", at: new Date(now - 7 * D).toISOString(), ip: "49.36.180.22", target: "seller-013" },
    { id: "aud-010", actorId: "staff-001", actorName: "Rajeev Menon", role: "Super Admin", action: "Created staff account — Arjun Sethi (Auction Manager)", module: "Admin Management", at: new Date(now - 10 * D).toISOString(), ip: "103.21.58.14", target: "staff-004" },
    { id: "aud-011", actorId: "staff-005", actorName: "Divya Iyer", role: "Admin", action: "Updated homepage banner — 'The Winter Jewels Edit'", module: "CMS", at: new Date(now - 3 * D).toISOString(), ip: "152.58.44.9", target: "banner-002" },
    { id: "aud-012", actorId: "staff-003", actorName: "Meher Kaul", role: "Auction Manager", action: "Closed auction DAR-2432 — declared sold to Rohan Khosla", module: "Auctions", at: new Date(now - 9 * D).toISOString(), ip: "103.21.58.31", target: "vehicle-roadster" },
    { id: "aud-013", actorId: "staff-001", actorName: "Rajeev Menon", role: "Super Admin", action: "Enabled anti-sniping extension to 2 minutes", module: "Settings", at: new Date(now - 12 * D).toISOString(), ip: "103.21.58.14", target: "platform-settings" },
    { id: "aud-014", actorId: "staff-002", actorName: "Neha Kulkarni", role: "Admin", action: "Resolved dispute DSP-3190 — anti-sniping clarification", module: "Disputes", at: new Date(now - 7 * D).toISOString(), ip: "49.36.180.22", target: "dsp-003" },
    { id: "aud-015", actorId: "staff-004", actorName: "Arjun Sethi", role: "Auction Manager", action: "Catalogued new lot — Steel Dive Watch with Ceramic Bezel", module: "Auctions", at: new Date(now - 1 * D - 6 * H).toISOString(), ip: "117.196.24.71", target: "watch-diver-steel" },
    { id: "aud-016", actorId: "staff-001", actorName: "Rajeev Menon", role: "Super Admin", action: "Changed display currency to INR and time zone to Asia/Kolkata", module: "Settings", at: new Date(now - 15 * D).toISOString(), ip: "103.21.58.14", target: "platform-settings" },
    { id: "aud-017", actorId: "staff-005", actorName: "Divya Iyer", role: "Admin", action: "Verified seller Marudhar Silver & Brass documents", module: "Sellers", at: new Date(now - 1 * D - 2 * H).toISOString(), ip: "152.58.44.9", target: "seller-011" },
    { id: "aud-018", actorId: "staff-003", actorName: "Meher Kaul", role: "Auction Manager", action: "Scheduled auction DAR-2440 — Goan Gabled Villa", module: "Auctions", at: new Date(now - 4 * D).toISOString(), ip: "103.21.58.31", target: "estate-villa" },
    { id: "aud-019", actorId: "staff-001", actorName: "Rajeev Menon", role: "Super Admin", action: "Updated role Admin — revoked payments.refund", module: "Roles & Permissions", at: new Date(now - 5 * D).toISOString(), ip: "103.21.58.14", target: "role-admin" },
    { id: "aud-020", actorId: "staff-002", actorName: "Neha Kulkarni", role: "Admin", action: "Published CMS page — Terms & Conditions (v2.3)", module: "CMS", at: new Date(now - 6 * D).toISOString(), ip: "49.36.180.22", target: "page-terms" },
  ];

  // ---------------- Seller products (demo seller-001) ----------------
  const products: Product[] = [
    { id: "prd-001", ref: "PRD-1001", sellerId: "seller-001", title: "Bridal Kundan & Uncut Diamond Necklace Set", categoryId: "cat-jewellery", description: "22k gold kundan set with rubies, emeralds and seed pearls. Necklace and jhumkas. Valuation certificate available.", condition: "Very good", images: ["/images/auctions/jewellery-kundan-necklace.jpg", "/images/auctions/jewellery-kundan-necklace-v2.jpg"], status: "active", createdAt: new Date(now - 12 * D).toISOString(), estimate: 1400000 },
    { id: "prd-002", ref: "PRD-1002", sellerId: "seller-001", title: "Royal Procession — Mewar School Miniature, c. 1780", categoryId: "cat-art", description: "Opaque pigment and gold on handmade paper, folio by a Mewar master. Published in 2011 survey.", condition: "Good", images: ["/images/auctions/art-mewar-miniature.jpg", "/images/auctions/art-mewar-miniature-v2.jpg"], status: "active", createdAt: new Date(now - 10 * D).toISOString(), estimate: 900000 },
    { id: "prd-003", ref: "PRD-1003", sellerId: "seller-001", title: "Engraved Brass Vessel, Bidri Work, c. 1880", categoryId: "cat-antiques", description: "Bidri alloy vessel with silver inlay, Deccan, 34 cm. Acquired from a Hyderabad collection.", condition: "Very good", images: ["/images/auctions/antiques-urn.jpg"], status: "active", createdAt: new Date(now - 9 * D).toISOString(), estimate: 220000 },
    { id: "prd-004", ref: "PRD-1004", sellerId: "seller-001", title: "Cartouche Pocket Watch, 18k Gold, c. 1905", categoryId: "cat-watches", description: "Enamel dial pocket watch with gold chain, recently serviced. Awaiting photography for auction.", condition: "Very good", images: ["/images/auctions/watch-pocket.jpg"], status: "draft", createdAt: new Date(now - 5 * D).toISOString(), estimate: 450000 },
    { id: "prd-005", ref: "PRD-1005", sellerId: "seller-001", title: "Silver Hookah Base with Gold Overlay, c. 1900", categoryId: "cat-antiques", description: "Late 19th-century silver hookah base with bidri-style overlay; estimated at ₹70,000–₹90,000. Photography pending.", condition: "Good", images: ["/images/auctions/antiques-teapot.jpg"], status: "draft", createdAt: new Date(now - 3 * D).toISOString(), estimate: 70000 },
    { id: "prd-006", ref: "PRD-1006", sellerId: "seller-001", title: "Jaipur Enamel Box and Cover, c. 1920", categoryId: "cat-collectibles", description: "Meenakari enamel box with floral patterns; small chip to interior. Archived after sale in November.", condition: "Good", images: ["/images/auctions/furniture-desk.jpg"], status: "archived", createdAt: new Date(now - 40 * D).toISOString(), estimate: 45000 },
  ];

  // ---------------- CMS ----------------
  const banners: CmsBanner[] = [
    { id: "banner-001", eyebrow: "Winter Sale · 14–21 December", title: "The Winter Jewels Edit", subtitle: "Certified rubies, emeralds and heirloom kundan from family collections — curated by our jewellery desk.", ctaLabel: "View the edit", ctaHref: "/auctions?category=cat-jewellery", image: "/images/hero/hero-main.jpg", active: true, placement: "Homepage Hero" },
    { id: "banner-002", eyebrow: "Spotlight · Jewellery", title: "Heirlooms, certified and catalogued", subtitle: "Every gemstone lot ships with an independent report and a condition note.", ctaLabel: "Explore Jewellery", ctaHref: "/auctions?category=cat-jewellery", image: "/images/auctions/jewellery-kundan-necklace.jpg", active: true, placement: "Featured Strip" },
    { id: "banner-003", eyebrow: "Spotlight · Watches", title: "Time, well kept", subtitle: "Vintage chronographs to modern grails, verified by our watchmaker.", ctaLabel: "Explore Watches", ctaHref: "/auctions?category=cat-watches", image: "/images/auctions/watch-royal-oak.jpg", active: true, placement: "Featured Strip" },
    { id: "banner-004", eyebrow: "Spotlight · Vehicles", title: "The Collector's Garage", subtitle: "Concours restorations and matching-numbers classics.", ctaLabel: "Explore Vehicles", ctaHref: "/auctions?category=cat-vehicles", image: "/images/auctions/vehicle-classic-coupe.jpg", active: true, placement: "Featured Strip" },
    { id: "banner-005", eyebrow: "Spring Sale · Coming soon", title: "The Modern & Contemporary Edit", subtitle: "A curated sale of post-independence Indian art. Consignments open.", ctaLabel: "Register interest", ctaHref: "/contact", image: "/images/auctions/art-landscape-monsoon.jpg", active: false, placement: "Homepage Hero" },
  ];

  const featuredIds = auctions
    .filter((a) => a.status === "live")
    .sort((a, b) => b.currentBid - a.currentBid)
    .slice(0, 8)
    .map((a) => a.id);

  const pages: CmsPage[] = [
    {
      id: "page-about", slug: "about-us", title: "About Darbar Auctions", excerpt: "A modern auction house for considered collecting — built on cataloguing, transparency and trust.", status: "published", updatedAt: new Date(now - 20 * D).toISOString(),
      body: "Darbar Auctions was founded in Mumbai in 2023 by a small group of collectors, auctioneers and technologists who believed the Indian secondary market deserved a more rigorous and more welcoming home.\n\nWe hold curated online sales across ten collecting categories — from Mewar miniatures and kundan jewellery to classic motor cars and industrial plant — each lot catalogued by a specialist and reviewed before publication.\n\nOur bidding platform is designed around clarity: every bid is on the record, every increment is published, and every winning bidder knows exactly what they will pay, inclusive of buyer's premium, before they commit.\n\nWhether you are consigning a single heirloom or building a collection, our team is available six days a week to advise, value and assist.",
    },
    { id: "page-terms", slug: "terms", title: "Terms & Conditions", excerpt: "Conditions of sale, bidding rules, buyer's premium and settlement terms.", status: "published", updatedAt: new Date(now - 6 * D).toISOString(), body: "1. These Conditions of Sale govern every auction conducted on Darbar Auctions.\n\n2. A buyer's premium of 12% (inclusive of GST) is added to the hammer price of every sold lot.\n\n3. Bids, once placed, are binding and may not be withdrawn except where a clear clerical error is established.\n\n4. Anti-sniping: any bid placed within the last two minutes of a lot's closing time extends the closing time by a further two minutes.\n\n5. Payment is due within seven days of the auction close. Goods are released only after funds have cleared.\n\n6. Titles and provenance are described in good faith; buyers are encouraged to request condition reports and additional photographs before bidding.\n\n7. Disputes are handled under our Disputes & Complaints procedure and are subject to arbitration in Mumbai." },
    { id: "page-privacy", slug: "privacy", title: "Privacy Policy", excerpt: "How we collect, use and protect your information.", status: "published", updatedAt: new Date(now - 25 * D).toISOString(), body: "We collect only the information required to run the auction: your contact details, bidding history, payment references and shipping addresses.\n\nWe never sell personal data. Information is shared with sellers only to the extent required to fulfil a sale, and with payment partners only to process a transaction.\n\nYou may request a copy of your data or ask us to correct it at any time by writing to the concierge desk." },
    { id: "page-how", slug: "how-it-works", title: "How It Works", excerpt: "Register, get verified, bid with confidence, and settle securely.", status: "published", updatedAt: new Date(now - 30 * D).toISOString(), body: "Register and verify: create an account, add your KYC and place a refundable security deposit to unlock bidding.\n\nBrowse and watch: explore catalogues by category, request condition reports and save lots to your watchlist.\n\nBid: place a bid at or above the minimum increment. If another bidder overtakes you we notify you immediately.\n\nWin and settle: at close, the leading bidder wins. Pay the hammer price plus buyer's premium within seven days. We arrange insured delivery or collection." },
    { id: "page-consign", slug: "consigning", title: "Selling With Darbar", excerpt: "From valuation to settlement — how consignments work.", status: "draft", updatedAt: new Date(now - 2 * D).toISOString(), body: "Consigning is straightforward. Send us photographs and any documentation, and a specialist will respond within two working days with an estimated range and proposed sale.\n\nOnce a lot is accepted it is catalogued, photographed and reviewed before publication. Sellers receive settlement within seven working days of cleared buyer payment, less the agreed commission." },
  ];

  const faqs: Faq[] = [
    { id: "faq-001", question: "How do I register to bid?", answer: "Create an account with your name, email and mobile number, complete KYC verification and place a refundable security deposit. Once approved, you can bid on any live lot.", category: "Account", published: true },
    { id: "faq-002", question: "What is the buyer's premium?", answer: "A premium of 12% inclusive of GST is added to the hammer price of every sold lot. The amount is displayed in your checkout summary before you pay.", category: "Buying", published: true },
    { id: "faq-003", question: "How do bid increments work?", answer: "Each lot has a published minimum increment. You may bid any amount at or above the current bid plus that increment. Increments rise in bands as the price increases.", category: "Buying", published: true },
    { id: "faq-004", question: "What happens if I am outbid?", answer: "You receive an immediate in-app and email notification. You can return to the lot and place a higher bid at any time before the close.", category: "Buying", published: true },
    { id: "faq-005", question: "When must I pay for a won lot?", answer: "Payment is due within seven days of the auction closing. You can pay by UPI, card, net banking or NEFT from the checkout page in your dashboard.", category: "Payments", published: false },
    { id: "faq-006", question: "How do I consign an item for sale?", answer: "Submit an auction request from your seller dashboard with photographs, provenance notes and your reserve expectation. Our specialists respond within two working days.", category: "Selling", published: true },
    { id: "faq-007", question: "Is my deposit refundable?", answer: "Yes. Your security deposit is refunded in full on request once you have no outstanding settlements.", category: "Payments", published: true },
  ];

  const sections: HomeSection[] = [
    { id: "sec-1", name: "Hero", description: "Headline, featured banner and search", visible: true, order: 1 },
    { id: "sec-2", name: "Live Auctions", description: "Lots closing soon across categories", visible: true, order: 2 },
    { id: "sec-3", name: "Featured Categories", description: "Category tiles with imagery", visible: true, order: 3 },
    { id: "sec-4", name: "Upcoming Auctions", description: "Lots opening this week", visible: true, order: 4 },
    { id: "sec-5", name: "Recently Added", description: "Newest catalogue entries", visible: true, order: 5 },
    { id: "sec-6", name: "Popular Auctions", description: "Most-watched live lots", visible: true, order: 6 },
    { id: "sec-7", name: "How It Works", description: "Four-step bidding guide", visible: true, order: 7 },
    { id: "sec-8", name: "Trust & Security", description: "Verification, escrow, insured delivery", visible: true, order: 8 },
    { id: "sec-9", name: "Newsletter", description: "Subscription strip", visible: true, order: 9 },
  ];

  const announcements: Announcement[] = [
    { id: "ann-001", title: "December Jewels Edit closes Friday", message: "A reminder that 14 jewellery lots close this Friday from 6 PM IST. Register early to avoid verification delays.", audience: "All Users", channels: ["Email", "In-App"], sentAt: new Date(now - 1 * D - 2 * H).toISOString(), sentBy: "Neha Kulkarni", recipients: 1284 },
    { id: "ann-002", title: "Scheduled maintenance — Sunday 2 AM IST", message: "Bidding will be read-only for approximately 30 minutes during planned platform maintenance.", audience: "All Users", channels: ["Email", "In-App"], sentAt: new Date(now - 4 * D).toISOString(), sentBy: "Rajeev Menon", recipients: 1284 },
    { id: "ann-003", title: "Payout cycle moving to Wednesday", message: "From this month, seller settlements will be released every Wednesday for the preceding week's cleared sales.", audience: "Sellers", channels: ["Email"], sentAt: new Date(now - 6 * D).toISOString(), sentBy: "Divya Iyer", recipients: 11 },
  ];

  const cms: CmsState = {
    banners, featuredIds, pages, faqs, sections, announcements,
    subscribers: ["aarti.subramani@example.in", "nikhil.bhatia@example.in", "leela.iyer@example.in", "omar.k@example.in", "ritika.sen@example.in"],
  };

  // ---------------- Platform settings ----------------
  const settings: PlatformSettings = {
    general: { siteName: "Darbar Auctions", tagline: "India's house for considered collecting", supportEmail: "concierge@darbarauctions.in", supportPhone: "+91 22 4890 1200", address: "The Arcade, 12 Kalaghoda Lane, Fort, Mumbai 400001", registrationOpen: true, maintenanceMode: false },
    branding: { brandColor: "#101b31", logoStyle: "monogram", heroImage: "/images/hero/hero-main.jpg" },
    locale: { currency: "INR", timezone: "Asia/Kolkata", dateFormat: "DD MMM YYYY", language: "English (India)" },
    auction: { defaultIncrementPct: 10, antiSniping: true, antiSnipingMinutes: 2, requireKyc: true, buyerPremiumPct: 12, autoApproveAuctions: false },
    notifications: { outbid: true, endingSoon: true, won: true, payment: true, weeklyDigest: false },
    payments: { upi: true, card: true, netbanking: true, wallet: false, escrow: true, payoutCycle: "Weekly" },
    email: { fromName: "Darbar Auctions", fromAddress: "no-reply@darbarauctions.in", replyTo: "concierge@darbarauctions.in", footerNote: "You are receiving this because you registered on Darbar Auctions." },
  };

  // ---------------- Support tickets ----------------
  const tickets: SupportTicket[] = [
    { id: "tkt-001", ref: "SUP-1041", name: "Tara Kulkarni", email: "tara.kulkarni@example.in", subject: "Unable to increase bidding limit", message: "I completed KYC yesterday but my limit still shows ₹5,00,000. Could you please check?", status: "open", createdAt: new Date(now - 5 * H).toISOString(), replies: [] },
    { id: "tkt-002", ref: "SUP-1040", name: "Aditya Chauhan", email: "aditya.chauhan@example.in", subject: "Condition report request — steel dive watch", message: "Could you share a short video of the bracelet clasp and a note on any desk-diving marks?", status: "in_progress", createdAt: new Date(now - 1 * D).toISOString(), replies: [{ author: "Meher Kaul (Auction Manager)", message: "Requested from the consignor; expect to share within 24 hours.", at: new Date(now - 20 * H).toISOString() }] },
    { id: "tkt-003", ref: "SUP-1036", name: "Nandini Reddy", email: "nandini.reddy@example.in", subject: "Invoice for insurance — lot DAR-2419", message: "Please issue a GST invoice in my company's name for the Kalam landscape.", status: "resolved", createdAt: new Date(now - 3 * D).toISOString(), replies: [{ author: "Divya Iyer (Admin)", message: "Invoice re-issued with your GSTIN. Copy emailed.", at: new Date(now - 2 * D).toISOString() }] },
  ];

  // ---------------- Recent platform activity feed ----------------
  const activity: ExtrasSeed["activity"] = [];
  let actSeq = 1;
  const addAct = (kind: ExtrasSeed["activity"][number]["kind"], message: string, at: number) => {
    activity.push({ id: `act-${String(actSeq++).padStart(3, "0")}`, kind, message, at: new Date(at).toISOString() });
  };
  addAct("bid", "Aarav Mehta placed a bid of ₹26,50,000 on Steel & Gold-Tone Chronograph, Ref. 26331", now - 18 * 60_000);
  addAct("payment", "Payment of ₹6,40,000 received for Carved Marble Portrait Bust", now - 42 * 60_000);
  addAct("auction", "New lot published — 1968 Motor Yacht — Twin Diesel, 42 ft", now - 1.4 * H);
  addAct("user", "New bidder registered — Gauri Pethkar (Nashik)", now - 2.3 * H);
  addAct("bid", "Priya Raghavan placed a bid of ₹5,20,000 on Terrestrial Library Globe, London, 1824", now - 3.1 * H);
  addAct("seller", "Seller application received — Konkan Coastal Homes", now - 4.5 * H);
  addAct("auction", "Auction closed — 16mm Film Projector with Original Reels sold for ₹1,12,000", now - 6 * H);
  addAct("system", "Anti-sniping extension applied to Steel & Gold-Tone Chronograph", now - 7.2 * H);
  addAct("payment", "Seller payout of ₹3,12,000 released to Jaipur Heritage Gallery", now - 9 * H);
  addAct("bid", "Rohan Khosla placed a bid of ₹34,50,000 on Goan Gabled Villa", now - 11 * H);
  addAct("user", "KYC approved for Aarav Mehta — bidding limit raised", now - 14 * H);
  addAct("auction", "Auction scheduled — 1948 Touring Saloon — Single Owner, Mumbai Registered", now - 20 * H);

  for (const a of auctions) {
    if (a.status === "live" && a.bidCount > 0) {
      const lastBid = [...bids].reverse().find((b) => b.auctionId === a.id);
      if (lastBid) addAct("bid", `${lastBid.bidderName} placed a bid of ₹${lastBid.amount.toLocaleString("en-IN")} on ${a.title}`, +new Date(lastBid.placedAt));
    }
  }
  activity.sort((a, b) => +new Date(b.at) - +new Date(a.at));

  return { transactions, orders, disputes, notifications, auditLogs, products, cms, settings, tickets, activity };
}

export function newId(prefix: string) {
  return uid(prefix);
}
