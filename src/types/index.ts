// ---------------------------------------------------------------------------
// Darbar Auctions — shared domain types (frontend prototype, mock data only)
// ---------------------------------------------------------------------------

export type Role = "super_admin" | "admin" | "auction_manager" | "seller" | "bidder";

export type CurrencyCode = "INR" | "USD" | "GBP" | "AED";

export type UserStatus = "active" | "suspended" | "pending";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  address?: string;
  bio?: string;
  status: UserStatus;
  joinedAt: string;
  kycVerified: boolean;
  hue: number;
  preferences?: {
    outbid?: boolean;
    endingSoon?: boolean;
    newsletter?: boolean;
    smsAlerts?: boolean;
    twoFactor?: boolean;
  };
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleId: string;
  role: "super_admin" | "admin" | "auction_manager";
  status: "active" | "inactive";
  joinedAt: string;
  lastLoginAt: string;
  hue: number;
}

export type VerificationStatus = "verified" | "pending" | "rejected";

export interface Seller {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  specialisation: string;
  verification: VerificationStatus;
  verificationNote?: string;
  rating: number;
  joinedAt: string;
  gstin: string;
  pan: string;
  commissionRate: number;
  bankAccount: string;
  about: string;
  hue: number;
  settings?: {
    autoPayout?: boolean;
    emailAlerts?: boolean;
    bidAlerts?: boolean;
  };
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  status: "active" | "hidden";
  featured: boolean;
}

export type AuctionStatus = "live" | "upcoming" | "ended" | "draft" | "paused" | "cancelled";
export type AuctionOutcome = "sold" | "unsold" | null;
export type AuctionType = "Standard" | "Reserve" | "No Reserve";

export interface AuctionSpec {
  label: string;
  value: string;
}

export interface Auction {
  id: string;
  lotRef: string;
  title: string;
  subtitle: string;
  description: string;
  categoryId: string;
  sellerId: string;
  images: string[];
  startingPrice: number;
  reservePrice: number;
  minIncrement: number;
  currentBid: number;
  bidCount: number;
  startAt: string;
  endAt: string;
  status: AuctionStatus;
  outcome: AuctionOutcome;
  winnerId: string | null;
  winnerName?: string | null;
  winningBid: number | null;
  condition: string;
  period: string;
  provenance: string;
  dimensions: string;
  specs: AuctionSpec[];
  terms: string;
  shipping: string;
  location: string;
  featured: boolean;
  tags: string[];
  views: number;
  watchers: number;
  auctionType: AuctionType;
  createdAt: string;
}

export type BidStatus = "leading" | "outbid" | "won" | "lost" | "retracted";

export interface Bid {
  id: string;
  auctionId: string;
  bidderId: string;
  bidderName: string;
  amount: number;
  placedAt: string;
  status: BidStatus;
  note?: string;
}

export type TxStatus = "completed" | "pending" | "failed" | "refunded";
export type TxMethod = "UPI" | "NEFT" | "Card" | "Net Banking" | "Wallet";
export type TxType =
  | "Auction Purchase"
  | "Seller Payout"
  | "Commission"
  | "Refund"
  | "Security Deposit"
  | "Buyer Premium";

export interface Transaction {
  id: string;
  ref: string;
  userId: string;
  userName: string;
  auctionId?: string;
  auctionTitle?: string;
  amount: number;
  method: TxMethod;
  status: TxStatus;
  type: TxType;
  date: string;
  note?: string;
}

export type OrderStatus = "pending_payment" | "paid" | "processing" | "shipped" | "delivered" | "cancelled";

export interface Order {
  id: string;
  ref: string;
  auctionId: string;
  auctionTitle: string;
  auctionImage: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  buyerPremium: number;
  status: OrderStatus;
  createdAt: string;
  shippingAddress: string;
  trackingId?: string;
  timeline: { label: string; at: string }[];
}

export type DisputeStatus = "open" | "under_review" | "escalated" | "resolved" | "rejected";
export type DisputeCategory = "Payment" | "Item Not as Described" | "Non-Delivery" | "Bidding" | "Other";

export interface DisputeNote {
  author: string;
  note: string;
  at: string;
}

export interface Dispute {
  id: string;
  ref: string;
  auctionId: string;
  auctionTitle: string;
  raisedById: string;
  raisedByName: string;
  againstId: string;
  againstName: string;
  category: DisputeCategory;
  subject: string;
  description: string;
  status: DisputeStatus;
  priority: "low" | "medium" | "high";
  createdAt: string;
  notes: DisputeNote[];
  resolution?: string;
  resolvedAt?: string;
}

export type NotificationKind = "outbid" | "ending" | "won" | "payment" | "auction" | "system" | "dispute";

export interface AppNotification {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  role: string;
  action: string;
  module: string;
  at: string;
  ip: string;
  target?: string;
}

export interface RoleDef {
  id: string;
  name: string;
  description: string;
  system: boolean;
  permissions: string[];
}

export interface Product {
  id: string;
  ref: string;
  sellerId: string;
  title: string;
  categoryId: string;
  description: string;
  condition: string;
  images: string[];
  status: "active" | "draft" | "archived";
  createdAt: string;
  estimate: number;
}

export type RequestStatus = "pending" | "approved" | "rejected" | "changes_requested";

export interface AuctionRequest {
  id: string;
  ref: string;
  sellerId: string;
  title: string;
  categoryId: string;
  description: string;
  condition: string;
  startingPrice: number;
  reservePrice: number;
  desiredStartAt: string;
  image: string;
  status: RequestStatus;
  submittedAt: string;
  reviewNote?: string;
}

export interface CmsBanner {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  active: boolean;
  placement: "Homepage Hero" | "Featured Strip" | "Category Banner";
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  status: "published" | "draft";
  updatedAt: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: "Buying" | "Selling" | "Payments" | "Account";
  published: boolean;
}

export interface HomeSection {
  id: string;
  name: string;
  description: string;
  visible: boolean;
  order: number;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  audience: "All Users" | "Bidders" | "Sellers" | "Staff";
  channels: string[];
  sentAt: string;
  sentBy: string;
  recipients: number;
}

export interface SupportTicket {
  id: string;
  ref: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
  replies: { author: string; message: string; at: string }[];
}

export interface ActivityEvent {
  id: string;
  kind: "bid" | "user" | "auction" | "payment" | "seller" | "system";
  message: string;
  at: string;
}

export interface CmsState {
  banners: CmsBanner[];
  featuredIds: string[];
  pages: CmsPage[];
  faqs: Faq[];
  sections: HomeSection[];
  announcements: Announcement[];
  subscribers: string[];
}

export interface PlatformSettings {
  general: {
    siteName: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    address: string;
    registrationOpen: boolean;
    maintenanceMode: boolean;
  };
  branding: {
    brandColor: string;
    logoStyle: "monogram" | "wordmark";
    heroImage: string;
  };
  locale: {
    currency: CurrencyCode;
    timezone: string;
    dateFormat: "DD MMM YYYY" | "MMM DD, YYYY" | "YYYY-MM-DD";
    language: string;
  };
  auction: {
    defaultIncrementPct: number;
    antiSniping: boolean;
    antiSnipingMinutes: number;
    requireKyc: boolean;
    buyerPremiumPct: number;
    autoApproveAuctions: boolean;
  };
  notifications: {
    outbid: boolean;
    endingSoon: boolean;
    won: boolean;
    payment: boolean;
    weeklyDigest: boolean;
  };
  payments: {
    upi: boolean;
    card: boolean;
    netbanking: boolean;
    wallet: boolean;
    escrow: boolean;
    payoutCycle: "Weekly" | "Fortnightly" | "Monthly";
  };
  email: {
    fromName: string;
    fromAddress: string;
    replyTo: string;
    footerNote: string;
  };
}

export type Session =
  | { kind: "staff"; id: string }
  | { kind: "seller"; id: string }
  | { kind: "bidder"; id: string }
  | null;

export interface DemoIdentity {
  key: string;
  label: string;
  name: string;
  email: string;
  role: Role;
  roleLabel: string;
  blurb: string;
  session: NonNullable<Session>;
  home: string;
}

export interface SeedUserRef {
  id: string;
  name: string;
}
