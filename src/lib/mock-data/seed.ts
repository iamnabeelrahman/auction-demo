import type {
  ActivityEvent, AppNotification, AuctionRequest, Auction, Bid, Category, CmsState, Dispute, Order, PlatformSettings,
  Product, Seller, StaffMember, SupportTicket, Transaction, User, AuditLog,
} from "@/types";
import { buildAuctions } from "./auctions";
import { CATEGORIES } from "./catalog";
import { buildExtras } from "./extras";
import { SELLERS, STAFF, USERS } from "./people";

export const STATE_VERSION = 4;

export interface SeedData {
  users: User[];
  staff: StaffMember[];
  sellers: Seller[];
  categories: Category[];
  auctions: Auction[];
  bids: Bid[];
  transactions: Transaction[];
  orders: Order[];
  disputes: Dispute[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  products: Product[];
  requests: AuctionRequest[];
  cms: CmsState;
  settings: PlatformSettings;
  tickets: SupportTicket[];
  activity: ActivityEvent[];
  watchlist: Record<string, string[]>;
}

export function buildSeed(now: number): SeedData {
  const H = 3600_000;
  const D = 24 * H;
  const { auctions, bids } = buildAuctions(now);
  const extras = buildExtras(auctions, bids, now);

  const requests: AuctionRequest[] = [
    {
      id: "req-001", ref: "AR-2014", sellerId: "seller-001", title: "Silver Hookah Base with Gold Overlay, c. 1900",
      categoryId: "cat-antiques", description: "Late 19th-century silver hookah base with bidri-style overlay, 22 cm. Some minor dents to base. Acquired from a Jodhpur family collection.",
      condition: "Good", startingPrice: 55000, reservePrice: 70000, desiredStartAt: new Date(now + 5 * D).toISOString(),
      image: "/images/auctions/antiques-teapot.jpg", status: "pending", submittedAt: new Date(now - 1 * D - 3 * H).toISOString(),
    },
    {
      id: "req-002", ref: "AR-2013", sellerId: "seller-001", title: "Marwar Enamel Earrings, Pair, c. 1940",
      categoryId: "cat-jewellery", description: "Meenakari enamel earrings in silver gilt with pearl drops. Light enamel loss to one earring.",
      condition: "Fair", startingPrice: 18000, reservePrice: 25000, desiredStartAt: new Date(now + 7 * D).toISOString(),
      image: "/images/auctions/jewellery-pendant.jpg", status: "pending", submittedAt: new Date(now - 10 * H).toISOString(),
    },
    {
      id: "req-003", ref: "AR-2009", sellerId: "seller-001", title: "Rajput School Portrait Study, Gouache, c. 1880",
      categoryId: "cat-art", description: "Bust portrait of a nobleman in profile, gouache on paper, 28 × 21 cm. Unframed.",
      condition: "Good", startingPrice: 60000, reservePrice: 85000, desiredStartAt: new Date(now + 10 * D).toISOString(),
      image: "/images/auctions/art-portrait-study.jpg", status: "changes_requested", submittedAt: new Date(now - 3 * D).toISOString(),
      reviewNote: "Please add a provenance note and a UV photograph of the sheet. The lot can be fast-tracked once received.",
    },
    {
      id: "req-004", ref: "AR-2005", sellerId: "seller-001", title: "Agra Marble Inlay Table Top, 24 in, c. 1970",
      categoryId: "cat-furniture", description: "Pietra dura marble table top with floral inlay. No base included.",
      condition: "Very good", startingPrice: 95000, reservePrice: 110000, desiredStartAt: new Date(now + 14 * D).toISOString(),
      image: "/images/auctions/furniture-rug.jpg", status: "rejected", submittedAt: new Date(now - 9 * D).toISOString(),
      reviewNote: "Category is not part of the December sale calendar. Please resubmit for the February furniture sale.",
    },
    {
      id: "req-005", ref: "AR-2011", sellerId: "seller-011", title: "Bidri Hookah with Silver Inlay, c. 1890",
      categoryId: "cat-antiques", description: "Marwar bidri hookah complete with bowl and stem, 34 cm. Two small repairs to the stem.",
      condition: "Good", startingPrice: 85000, reservePrice: 110000, desiredStartAt: new Date(now + 9 * D).toISOString(),
      image: "/images/auctions/antiques-urn.jpg", status: "pending", submittedAt: new Date(now - 2 * D).toISOString(),
    },
    {
      id: "req-006", ref: "AR-2007", sellerId: "seller-009", title: "Teak Planter's Writing Table, c. 1920",
      categoryId: "cat-furniture", description: "Single-pedestal teak writing table with green leather top. Refinished.",
      condition: "Restored", startingPrice: 140000, reservePrice: 160000, desiredStartAt: new Date(now + 4 * D).toISOString(),
      image: "/images/auctions/furniture-desk.jpg", status: "approved", submittedAt: new Date(now - 5 * D).toISOString(),
      reviewNote: "Approved for the January furniture week. Catalogue slot DAR-2450.",
    },
  ];

  // Initial watchlists
  const watchlist: Record<string, string[]> = {
    "user-001": ["watch-chronograph-vintage", "electronics-gramophone", "art-mewar-miniature", "jewellery-kundan-necklace", "watch-diver-steel", "estate-villa"],
    "user-003": ["vehicle-roadster", "watch-royal-oak"],
    "user-007": ["vehicle-classic-coupe", "estate-apartment"],
  };

  return {
    users: structuredClone(USERS),
    staff: structuredClone(STAFF),
    sellers: structuredClone(SELLERS),
    categories: structuredClone(CATEGORIES),
    auctions,
    bids,
    transactions: extras.transactions,
    orders: extras.orders,
    disputes: extras.disputes,
    notifications: extras.notifications,
    auditLogs: extras.auditLogs,
    products: extras.products,
    requests,
    cms: extras.cms,
    settings: extras.settings,
    tickets: extras.tickets,
    activity: extras.activity,
    watchlist,
  };
}
