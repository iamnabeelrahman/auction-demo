"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ActivityEvent, Announcement, AppNotification, Auction, AuctionRequest, AuditLog, Bid, CmsBanner, CmsPage, CmsState,
  Dispute, DisputeStatus, Faq, Order, OrderStatus, PlatformSettings, Product, RoleDef, Seller, Session,
  StaffMember, SupportTicket, Transaction, TxMethod, TxStatus, User, UserStatus, VerificationStatus,
} from "@/types";
import { DEMO_IDENTITIES, STORAGE_KEY, ALL_PERMISSION_KEYS } from "@/lib/constants";
import { ROLES as SEED_ROLES } from "@/lib/mock-data/extras";
import { buildSeed, STATE_VERSION, type SeedData } from "@/lib/mock-data/seed";
import { slugify, uid } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Result helper
// ---------------------------------------------------------------------------
export interface ActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

const ok = (message: string, id?: string): ActionResult => ({ ok: true, message, id });
const fail = (message: string): ActionResult => ({ ok: false, message });

// ---------------------------------------------------------------------------
// Store shape
// ---------------------------------------------------------------------------
export interface AppState extends SeedData {
  hydrated: boolean;
  session: Session;
  seededAt: number;
  roles: RoleDef[];
  sidebarCollapsed: boolean;
  bidderView: "grid" | "list";
}

export interface AppActions {
  setHydrated: (v: boolean) => void;
  resetDemo: () => void;

  // session
  loginAs: (identityKey: string) => ActionResult;
  loginWithEmail: (email: string, password: string) => ActionResult;
  registerBidder: (payload: { name: string; email: string; phone: string; city: string; state: string; password: string }) => ActionResult;
  logout: () => void;
  impersonateEmail: (email: string) => ActionResult;

  // watchlist
  toggleWatch: (auctionId: string) => ActionResult;
  isWatched: (auctionId: string, userId?: string) => boolean;

  // bidding
  placeBid: (auctionId: string, amount: number, note?: string) => ActionResult;

  // clock
  syncClock: (now: number) => void;

  // notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId?: string) => void;
  pushNotification: (n: Omit<AppNotification, "id" | "createdAt" | "read">) => void;

  // orders / payments
  payOrder: (orderId: string, method: TxMethod) => ActionResult;
  advanceOrderStatus: (orderId: string, status: OrderStatus) => ActionResult;
  refundTransaction: (txnId: string) => ActionResult;
  settlePayout: (txnId: string) => ActionResult;

  // disputes
  addDisputeNote: (id: string, note: string, author: string, status?: DisputeStatus) => void;
  resolveDispute: (id: string, resolution: string, status: DisputeStatus, author: string) => ActionResult;

  // users
  updateUser: (id: string, patch: Partial<User>) => ActionResult;
  setUserStatus: (id: string, status: UserStatus) => ActionResult;
  addUser: (payload: { name: string; email: string; phone: string; city: string; state: string }) => ActionResult;

  // staff
  addStaff: (payload: { name: string; email: string; phone: string; roleId: string; role: StaffMember["role"] }) => ActionResult;
  updateStaff: (id: string, patch: Partial<StaffMember>) => ActionResult;
  setStaffStatus: (id: string, status: StaffMember["status"]) => ActionResult;
  assignStaffRole: (id: string, roleId: string) => ActionResult;

  // sellers
  setSellerVerification: (id: string, verification: VerificationStatus, note?: string) => ActionResult;
  updateSeller: (id: string, patch: Partial<Seller>) => ActionResult;

  // categories
  saveCategory: (payload: {
    id?: string; name: string; description: string; image?: string; featured?: boolean; status?: "active" | "hidden"; slug?: string;
  }) => ActionResult;
  deleteCategory: (id: string) => ActionResult;
  toggleCategoryStatus: (id: string) => ActionResult;

  // auctions
  saveAuction: (payload: Partial<Auction> & { title: string; categoryId: string; sellerId: string }) => ActionResult;
  setAuctionStatus: (id: string, status: Auction["status"]) => ActionResult;
  closeAuction: (id: string) => ActionResult;
  deleteAuction: (id: string) => ActionResult;
  toggleFeatured: (id: string) => void;

  // bids (admin)
  retractBid: (bidId: string) => ActionResult;

  // requests
  submitRequest: (payload: Omit<AuctionRequest, "id" | "ref" | "sellerId" | "status" | "submittedAt">) => ActionResult;
  reviewRequest: (id: string, decision: "approved" | "rejected" | "changes_requested", note: string) => ActionResult;
  convertRequestToAuction: (requestId: string) => ActionResult;

  // products (seller)
  saveProduct: (payload: Partial<Product> & { title: string; categoryId: string; sellerId: string }) => ActionResult;
  deleteProduct: (id: string) => ActionResult;
  setProductStatus: (id: string, status: Product["status"]) => void;

  // CMS
  saveBanner: (payload: Partial<CmsBanner> & { title: string }) => ActionResult;
  deleteBanner: (id: string) => void;
  toggleBanner: (id: string) => void;
  setFeaturedIds: (ids: string[]) => void;
  savePage: (payload: Partial<CmsPage> & { title: string; slug: string; body: string }) => ActionResult;
  deletePage: (id: string) => void;
  saveFaq: (payload: Partial<Faq> & { question: string; answer: string }) => ActionResult;
  deleteFaq: (id: string) => void;
  toggleFaqPublished: (id: string) => void;
  toggleHomeSection: (id: string) => void;
  moveHomeSection: (id: string, dir: -1 | 1) => void;
  sendAnnouncement: (payload: { title: string; message: string; audience: Announcement["audience"]; channels: string[] }) => ActionResult;
  subscribeNewsletter: (email: string) => ActionResult;

  // roles & settings
  saveRole: (payload: Partial<RoleDef> & { name: string; description: string }) => ActionResult;
  deleteRole: (id: string) => ActionResult;
  toggleRolePermission: (roleId: string, permission: string) => void;
  updateSettings: <K extends keyof PlatformSettings>(section: K, patch: Partial<PlatformSettings[K]>) => void;

  // tickets
  replyTicket: (id: string, message: string, author: string) => void;
  setTicketStatus: (id: string, status: SupportTicket["status"]) => void;

  // ui
  toggleSidebar: () => void;
  setBidderView: (v: "grid" | "list") => void;

  // internal audit trail helper
  addAudit: (action: string, module: string, target?: string) => void;
}

export type AppStore = AppState & AppActions;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeInitialState(): AppState {
  const now = Date.now();
  const seed = buildSeed(now);
  return {
    ...seed,
    hydrated: false,
    session: null,
    seededAt: now,
    roles: buildInitialRoles(),
    sidebarCollapsed: false,
    bidderView: "grid",
  };
}

function buildInitialRoles(): RoleDef[] {
  return structuredClone(SEED_ROLES);
}

function activityItem(kind: ActivityEvent["kind"], message: string, at = new Date().toISOString()): ActivityEvent {
  return { id: uid("act"), kind, message, at };
}

function auctionImageFallback(a: Auction): Auction {
  return a;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...makeInitialState(),

      setHydrated: (v) => set({ hydrated: v }),
      resetDemo: () => {
        const fresh = makeInitialState();
        const current = get().session;
        const stillValid =
          current === null ||
          (current.kind === "staff" && fresh.staff.some((m) => m.id === current.id)) ||
          (current.kind === "seller" && fresh.sellers.some((m) => m.id === current.id)) ||
          (current.kind === "bidder" && fresh.users.some((m) => m.id === current.id));
        set({ ...fresh, hydrated: true, session: stillValid ? current : null, sidebarCollapsed: get().sidebarCollapsed });
        try {
          window.localStorage.removeItem(STORAGE_KEY);
          window.localStorage.removeItem("darbar-auctions-session");
        } catch {
          /* storage unavailable */
        }
      },

      // ------------------------- session ------------------------------------
      loginAs: (identityKey) => {
        const ident = DEMO_IDENTITIES.find((d) => d.key === identityKey);
        if (!ident) return fail("Unknown demo identity");
        set({ session: ident.session });
        get().addAudit(`Signed in as ${ident.roleLabel} (demo)`, "Authentication");
        return ok(`Signed in as ${ident.name} · ${ident.roleLabel}`, ident.home);
      },
      loginWithEmail: (email, password) => {
        const clean = email.trim().toLowerCase();
        const ident = DEMO_IDENTITIES.find((d) => d.email.toLowerCase() === clean);
        if (!password || password.length < 6) return fail("Enter your password (demo password: demo1234)");
        if (!ident) return fail("No demo account matches that email. Try one of the demo accounts listed.");
        // Also verify identity actually exists in state
        if (ident.session.kind === "staff" && !get().staff.some((s) => s.id === ident.session.id)) {
          return fail("This staff account no longer exists.");
        }
        set({ session: ident.session });
        get().addAudit(`${ident.name} signed in`, "Authentication");
        return ok(`Welcome back, ${ident.name.split(" ")[0]}`, ident.home);
      },
      registerBidder: (payload) => {
        const existing = get().users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
        if (existing) return fail("An account with this email already exists");
        const newUser: User = {
          id: `user-${String(get().users.length + 1).padStart(3, "0")}`,
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          city: payload.city,
          state: payload.state,
          status: "active",
          joinedAt: new Date().toISOString(),
          kycVerified: false,
          hue: 200 + (get().users.length * 37) % 140,
          preferences: { outbid: true, endingSoon: true, newsletter: true, smsAlerts: false, twoFactor: false },
        };
        set((s) => ({
          users: [newUser, ...s.users],
          session: { kind: "bidder", id: newUser.id },
          activity: [
            activityItem("user", `New bidder registered — ${newUser.name} (${newUser.city})`),
            ...s.activity,
          ],
        }));
        get().addAudit(`New bidder registered — ${newUser.name}`, "Users", newUser.id);
        return ok(`Welcome to Darbar Auctions, ${payload.name.split(" ")[0]}!`, newUser.id);
      },
      logout: () => {
        set({ session: null });
      },
      impersonateEmail: (email) => {
        const clean = email.trim().toLowerCase();
        const ident = DEMO_IDENTITIES.find((d) => d.email.toLowerCase() === clean);
        if (ident) {
          set({ session: ident.session });
          return ok(`Now viewing as ${ident.name}`, ident.home);
        }
        // Support any seeded bidder / seller / staff by email
        const staff = get().staff.find((s) => s.email.toLowerCase() === clean);
        if (staff) {
          set({ session: { kind: "staff", id: staff.id } });
          return ok(`Now viewing as ${staff.name}`, "/admin");
        }
        const seller = get().sellers.find((s) => s.email.toLowerCase() === clean);
        if (seller) {
          set({ session: { kind: "seller", id: seller.id } });
          return ok(`Now viewing as ${seller.name}`, "/seller");
        }
        const user = get().users.find((u) => u.email.toLowerCase() === clean);
        if (user) {
          set({ session: { kind: "bidder", id: user.id } });
          return ok(`Now viewing as ${user.name}`, "/user");
        }
        return fail("No account with that email in the demo");
      },

      // ------------------------- watchlist ----------------------------------
      toggleWatch: (auctionId) => {
        const s = get();
        const uidSession = s.session?.kind === "bidder" ? s.session.id : null;
        if (!uidSession) return fail("Sign in as a bidder to use your watchlist");
        const current = s.watchlist[uidSession] ?? [];
        const has = current.includes(auctionId);
        set({
          watchlist: {
            ...s.watchlist,
            [uidSession]: has ? current.filter((id) => id !== auctionId) : [auctionId, ...current],
          },
        });
        return ok(has ? "Removed from watchlist" : "Added to watchlist");
      },
      isWatched: (auctionId, userId) => {
        const s = get();
        const id = userId ?? (s.session?.kind === "bidder" ? s.session.id : null);
        if (!id) return false;
        return (s.watchlist[id] ?? []).includes(auctionId);
      },

      // ------------------------- bidding ------------------------------------
      placeBid: (auctionId, amount, note) => {
        const s = get();
        if (s.session?.kind !== "bidder") return fail("Sign in with a bidder account to place bids");
        const bidderId = s.session.id;
        const bidder = s.users.find((u) => u.id === bidderId);
        if (!bidder) return fail("Bidder account not found");
        if (bidder.status !== "active") return fail("Your account is not active. Contact support.");
        const auction = s.auctions.find((a) => a.id === auctionId);
        if (!auction) return fail("Auction not found");
        const now = Date.now();
        if (auction.status !== "live") return fail("This auction is not open for bidding");
        if (new Date(auction.endAt).getTime() <= now) {
          get().syncClock(now);
          return fail("This auction has just closed");
        }
        if (!Number.isFinite(amount) || amount <= 0) return fail("Enter a valid bid amount");
        const minNext = auction.bidCount === 0 ? auction.startingPrice : auction.currentBid + auction.minIncrement;
        if (amount < minNext) return fail(`Bid must be at least ${formatInr(minNext)}`);
        if (!Number.isInteger(amount)) return fail("Bids must be in whole rupees");

        const prevLeader = s.bids.filter((b) => b.auctionId === auctionId && b.status === "leading")[0];
        if (prevLeader && prevLeader.bidderId === bidderId) {
          return fail("You are already the leading bidder on this lot");
        }

        const newBid: Bid = {
          id: uid("bid"),
          auctionId,
          bidderId,
          bidderName: bidder.name,
          amount,
          placedAt: new Date(now).toISOString(),
          status: "leading",
          note,
        };

        // Anti-sniping extension
        const settings = s.settings.auction;
        let newEnd = auction.endAt;
        let extended = false;
        if (settings.antiSniping) {
          const msLeft = new Date(auction.endAt).getTime() - now;
          if (msLeft < settings.antiSnipingMinutes * 60_000) {
            newEnd = new Date(now + settings.antiSnipingMinutes * 60_000).toISOString();
            extended = true;
          }
        }

        const notifications: AppNotification[] = [
          {
            id: uid("ntf"), userId: bidderId, kind: "auction",
            title: "Bid placed successfully",
            message: `Your bid of ${formatInr(amount)} on “${auction.title}” is now the leading bid.`,
            createdAt: new Date(now).toISOString(), read: false, link: `/auction/${auctionId}`,
          },
        ];
        if (prevLeader && prevLeader.bidderId !== bidderId) {
          notifications.unshift({
            id: uid("ntf"), userId: prevLeader.bidderId, kind: "outbid",
            title: "You have been outbid",
            message: `Another bidder placed ${formatInr(amount)} on “${auction.title}”. Your bid of ${formatInr(prevLeader.amount)} is no longer leading.`,
            createdAt: new Date(now).toISOString(), read: false, link: `/auction/${auctionId}`,
          });
        }

        set({
          auctions: s.auctions.map((a) =>
            a.id === auctionId
              ? { ...a, currentBid: amount, bidCount: a.bidCount + 1, endAt: newEnd, watchers: a.watchers }
              : a,
          ),
          bids: [
            ...s.bids.map((b) => (b.auctionId === auctionId && b.status === "leading" ? { ...b, status: "outbid" as const } : b)),
            newBid,
          ],
          notifications: [...notifications, ...s.notifications],
          activity: [
            activityItem("bid", `${bidder.name} placed a bid of ${formatInr(amount)} on ${auction.title}`, new Date(now).toISOString()),
            ...s.activity,
          ].slice(0, 80),
        });
        get().addAudit(`Placed bid of ${formatInr(amount)} on ${auction.lotRef}`, "Bids", auctionId);
        return ok(extended ? `Bid placed — anti-sniping extended the close by ${settings.antiSnipingMinutes} min` : `Bid of ${formatInr(amount)} placed — you are leading`);
      },

      // ------------------------- clock --------------------------------------
      syncClock: (now) => {
        const s = get();
        let changed = false;
        const notifications: AppNotification[] = [];
        const newOrders: Order[] = [];
        const newTx: Transaction[] = [];
        const newActivity: { id: string; kind: "bid" | "user" | "auction" | "payment" | "seller" | "system"; message: string; at: string }[] = [];

        const auctions = s.auctions.map((a) => {
          if (a.status === "upcoming" && new Date(a.startAt).getTime() <= now) {
            changed = true;
            newActivity.push(activityItem("auction", `Auction opened — ${a.title}`, new Date(now).toISOString()));
            return { ...a, status: "live" as const };
          }
          if (a.status === "live" && new Date(a.endAt).getTime() <= now) {
            changed = true;
            return a; // settled below
          }
          return a;
        });

        // settle newly expired live auctions
        const toSettle = auctions.filter((a) => a.status === "live" && new Date(a.endAt).getTime() <= now);
        const settledMap = new Map<string, Auction>();
        for (const a of toSettle) {
          const auctionBids = s.bids.filter((b) => b.auctionId === a.id).sort((x, y) => +new Date(y.placedAt) - +new Date(x.placedAt));
          const top = auctionBids[0];
          const reserveMet = a.currentBid >= a.reservePrice && top;
          const sold = Boolean(reserveMet && top);
          const winner = sold && top ? s.users.find((u) => u.id === top.bidderId) : undefined;
          const seller = s.sellers.find((sl) => sl.id === a.sellerId);
          const closed: Auction = {
            ...a,
            status: "ended",
            outcome: sold ? "sold" : "unsold",
            winnerId: sold && top ? top.bidderId : null,
            winnerName: sold && winner ? winner.name : null,
            winningBid: sold ? top.amount : null,
          };
          settledMap.set(a.id, closed);
          newActivity.push(activityItem("auction", sold ? `Auction closed — ${a.title} sold for ${formatInr(top.amount)}` : `Auction closed — ${a.title} remained unsold`, new Date(now).toISOString()));

          if (sold && top && winner && seller) {
            const premium = Math.round(top.amount * 0.12);
            const total = top.amount + premium;
            const orderId = uid("ord");
            newOrders.push({
              id: orderId, ref: `ORD-${Math.floor(2500 + Math.random() * 4000)}`, auctionId: a.id, auctionTitle: a.title, auctionImage: a.images[0],
              buyerId: winner.id, buyerName: winner.name, sellerId: seller.id, sellerName: seller.name, amount: total, buyerPremium: premium,
              status: "pending_payment", createdAt: new Date(now).toISOString(), shippingAddress: winner.address ?? `${winner.city}, ${winner.state}`,
              timeline: [{ label: "Auction closed — you won", at: new Date(now).toISOString() }],
            });
            newTx.push({
              id: uid("txn"), ref: `TXN${Math.floor(900000 + Math.random() * 90000)}`, userId: winner.id, userName: winner.name, auctionId: a.id, auctionTitle: a.title,
              amount: total, method: "UPI" as TxMethod, status: "pending" as TxStatus, type: "Auction Purchase" as const, date: new Date(now).toISOString(), note: "Awaiting buyer payment within 7-day window",
            });
            notifications.push({
              id: uid("ntf"), userId: winner.id, kind: "won", title: "Congratulations — you won a lot",
              message: `You won “${a.title}” for ${formatInr(top.amount)}. Complete payment within 7 days to arrange delivery.`,
              createdAt: new Date(now).toISOString(), read: false, link: "/user/won",
            });
          } else if (top) {
            const topBidder = s.users.find((u) => u.id === top.bidderId);
            if (topBidder) {
              notifications.push({
                id: uid("ntf"), userId: topBidder.id, kind: "auction", title: "Auction closed — reserve not met",
                message: `“${a.title}” closed without reaching its reserve. Your bid was not successful.`,
                createdAt: new Date(now).toISOString(), read: false, link: `/auction/${a.id}`,
              });
            }
          }
        }

        if (!changed) return;

        const finalAuctions = auctions.map((a) => settledMap.get(a.id) ?? a);
        const settledIds = new Set(settledMap.keys());
        const finalBids = s.bids.map((b) => {
          if (!settledIds.has(b.auctionId)) return b;
          const target = settledMap.get(b.auctionId)!;
          if (target.outcome === "sold" && target.winnerId === b.bidderId && b.status === "leading") return { ...b, status: "won" as const };
          return b.status === "retracted" ? b : { ...b, status: "lost" as const };
        });

        set({
          auctions: finalAuctions,
          bids: finalBids,
          orders: [...newOrders, ...s.orders],
          transactions: [...newTx, ...s.transactions],
          notifications: [...notifications, ...s.notifications],
          activity: [...newActivity, ...s.activity].slice(0, 80),
        });
      },

      // ------------------------- notifications ------------------------------
      markNotificationRead: (id) =>
        set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllNotificationsRead: (userId) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            userId === undefined || (userId === "seller" && (n.kind === "auction" || n.kind === "dispute" || n.kind === "system")) || n.userId === userId
              ? { ...n, read: true }
              : n,
          ),
        })),
      pushNotification: (n) =>
        set((s) => ({ notifications: [{ ...n, id: uid("ntf"), createdAt: new Date().toISOString(), read: false }, ...s.notifications] })),

      // ------------------------- orders / payments --------------------------
      payOrder: (orderId, method) => {
        const s = get();
        if (s.session?.kind !== "bidder") return fail("Sign in as a bidder to complete checkout");
        const order = s.orders.find((o) => o.id === orderId);
        if (!order) return fail("Order not found");
        if (order.buyerId !== s.session.id) return fail("This order belongs to another account");
        if (order.status !== "pending_payment") return fail("This order is already paid");
        const now = new Date().toISOString();
        const txn: Transaction = {
          id: uid("txn"), ref: `TXN${Math.floor(900000 + Math.random() * 90000)}`, userId: order.buyerId, userName: order.buyerName,
          auctionId: order.auctionId, auctionTitle: order.auctionTitle, amount: order.amount, method, status: "completed",
          type: "Auction Purchase", date: now, note: `Checkout for ${order.ref} (incl. buyer premium ${formatInr(order.buyerPremium)})`,
        };
        set({
          orders: s.orders.map((o) =>
            o.id === orderId
              ? { ...o, status: "paid", timeline: [...o.timeline, { label: `Payment received via ${method}`, at: now }, { label: "Seller notified for dispatch", at: now }] }
              : o,
          ),
          transactions: [txn, ...s.transactions],
          notifications: [
            { id: uid("ntf"), userId: order.buyerId, kind: "payment", title: "Payment received", message: `We received ${formatInr(order.amount)} for ${order.auctionTitle}. The seller has been notified for dispatch.`, createdAt: now, read: false, link: "/user/won" },
            ...s.notifications,
          ],
          activity: [activityItem("payment", `Payment of ${formatInr(order.amount)} received for ${order.auctionTitle}`, now), ...s.activity].slice(0, 80),
        });
        get().addAudit(`Buyer completed payment for ${order.ref} via ${method}`, "Payments", orderId);
        return ok("Payment successful — your order is confirmed");
      },
      advanceOrderStatus: (orderId, status) => {
        const s = get();
        const order = s.orders.find((o) => o.id === orderId);
        if (!order) return fail("Order not found");
        const labels: Record<OrderStatus, string> = {
          pending_payment: "Payment pending", paid: "Payment received", processing: "Processing for dispatch",
          shipped: "Dispatched", delivered: "Delivered", cancelled: "Cancelled",
        };
        const now = new Date().toISOString();
        set({
          orders: s.orders.map((o) =>
            o.id === orderId
              ? { ...o, status, timeline: [...o.timeline, { label: labels[status], at: now }], trackingId: status === "shipped" && !o.trackingId ? `DARX${Math.floor(10000000 + Math.random() * 89999999)}IN` : o.trackingId }
              : o,
          ),
        });
        get().addAudit(`Order ${order.ref} moved to ${labels[status]}`, "Orders", orderId);
        return ok(`Order ${order.ref} updated to “${labels[status]}”`);
      },
      refundTransaction: (txnId) => {
        const s = get();
        const txn = s.transactions.find((t) => t.id === txnId);
        if (!txn) return fail("Transaction not found");
        if (txn.status !== "completed") return fail("Only completed transactions can be refunded");
        const now = new Date().toISOString();
        const refund: Transaction = {
          id: uid("txn"), ref: `TXN${Math.floor(900000 + Math.random() * 90000)}`, userId: txn.userId, userName: txn.userName,
          auctionId: txn.auctionId, auctionTitle: txn.auctionTitle, amount: -Math.abs(txn.amount), method: txn.method, status: "completed",
          type: "Refund", date: now, note: `Refund against ${txn.ref}`,
        };
        set({
          transactions: [...s.transactions.map((t) => (t.id === txnId ? { ...t, status: "refunded" as TxStatus } : t)), refund],
          activity: [activityItem("payment", `Refund of ${formatInr(Math.abs(txn.amount))} issued to ${txn.userName}`, now), ...s.activity].slice(0, 80),
        });
        get().addAudit(`Issued refund against ${txn.ref}`, "Payments", txnId);
        return ok(`Refund of ${formatInr(Math.abs(txn.amount))} issued to ${txn.userName}`);
      },
      settlePayout: (txnId) => {
        const s = get();
        const txn = s.transactions.find((t) => t.id === txnId);
        if (!txn) return fail("Payout not found");
        if (txn.status !== "pending") return fail("This payout is not pending");
        const now = new Date().toISOString();
        set({ transactions: s.transactions.map((t) => (t.id === txnId ? { ...t, status: "completed", date: now } : t)) });
        get().addAudit(`Released payout ${txn.ref} to ${txn.userName}`, "Payments", txnId);
        return ok(`Payout of ${formatInr(Math.abs(txn.amount))} released to ${txn.userName}`);
      },

      // ------------------------- disputes -----------------------------------
      addDisputeNote: (id, note, author, status) =>
        set((s) => ({
          disputes: s.disputes.map((d) =>
            d.id === id
              ? { ...d, status: status ?? d.status, notes: [...d.notes, { author, note, at: new Date().toISOString() }] }
              : d,
          ),
        })),
      resolveDispute: (id, resolution, status, author) => {
        const s = get();
        const d = s.disputes.find((x) => x.id === id);
        if (!d) return fail("Dispute not found");
        const now = new Date().toISOString();
        set({
          disputes: s.disputes.map((x) =>
            x.id === id
              ? { ...x, status, resolution, resolvedAt: status === "resolved" || status === "rejected" ? now : undefined, notes: [...x.notes, { author, note: resolution, at: now }] }
              : x,
          ),
          notifications: d.raisedById
            ? [{ id: uid("ntf"), userId: d.raisedById, kind: "dispute", title: `Dispute ${d.ref} updated`, message: `Your dispute “${d.subject}” has been marked ${status.replace("_", " ")}. ${resolution}`, createdAt: now, read: false, link: "/user/notifications" }, ...s.notifications]
            : s.notifications,
        });
        get().addAudit(`Updated dispute ${d.ref} → ${status}`, "Disputes", id);
        return ok(`Dispute ${d.ref} updated`);
      },

      // ------------------------- users --------------------------------------
      updateUser: (id, patch) => {
        const s = get();
        if (!s.users.some((u) => u.id === id)) return fail("User not found");
        set({ users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
        get().addAudit(`Updated user profile — ${patch.name ?? id}`, "Users", id);
        return ok("Profile updated");
      },
      setUserStatus: (id, status) => {
        const s = get();
        const u = s.users.find((x) => x.id === id);
        if (!u) return fail("User not found");
        set({ users: s.users.map((x) => (x.id === id ? { ...x, status } : x)) });
        get().addAudit(`${status === "active" ? "Activated" : status === "suspended" ? "Suspended" : "Marked pending"} user ${u.name}`, "Users", id);
        return ok(`${u.name} is now ${status}`);
      },
      addUser: (payload) => {
        const s = get();
        if (s.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) return fail("Email already registered");
        const user: User = {
          id: uid("user"), ...payload, status: "active", joinedAt: new Date().toISOString(), kycVerified: false,
          hue: 40 + (s.users.length * 47) % 300,
        };
        set({ users: [user, ...s.users] });
        get().addAudit(`Created bidder account — ${user.name}`, "Users", user.id);
        return ok(`Bidder account created for ${user.name}`, user.id);
      },

      // ------------------------- staff --------------------------------------
      addStaff: (payload) => {
        const s = get();
        if (s.staff.some((x) => x.email.toLowerCase() === payload.email.toLowerCase())) return fail("Email already in use");
        const member: StaffMember = {
          id: uid("staff"), ...payload, status: "active", joinedAt: new Date().toISOString(), lastLoginAt: new Date().toISOString(), hue: 30 + (s.staff.length * 53) % 300,
        };
        set({ staff: [...s.staff, member] });
        get().addAudit(`Created staff account — ${member.name}`, "Admin Management", member.id);
        return ok(`Admin account created for ${member.name}`, member.id);
      },
      updateStaff: (id, patch) => {
        set((s) => ({ staff: s.staff.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
        get().addAudit(`Updated staff account — ${patch.name ?? id}`, "Admin Management", id);
        return ok("Staff account updated");
      },
      setStaffStatus: (id, status) => {
        const s = get();
        const m = s.staff.find((x) => x.id === id);
        if (!m) return fail("Staff member not found");
        if (m.id === "staff-001" && status === "inactive") return fail("The primary Super Admin cannot be deactivated");
        set({ staff: s.staff.map((x) => (x.id === id ? { ...x, status } : x)) });
        get().addAudit(`${status === "active" ? "Activated" : "Deactivated"} staff account ${m.name}`, "Admin Management", id);
        return ok(`${m.name} ${status === "active" ? "activated" : "deactivated"}`);
      },
      assignStaffRole: (id, roleId) => {
        const s = get();
        const m = s.staff.find((x) => x.id === id);
        const role = s.roles.find((r) => r.id === roleId);
        if (!m || !role) return fail("Staff member or role not found");
        const mapped: StaffMember["role"] = role.name === "Super Admin" ? "super_admin" : role.name === "Auction Manager" ? "auction_manager" : "admin";
        set({ staff: s.staff.map((x) => (x.id === id ? { ...x, roleId, role: mapped } : x)) });
        get().addAudit(`Assigned role ${role.name} to ${m.name}`, "Roles & Permissions", id);
        return ok(`${m.name} assigned to ${role.name}`);
      },

      // ------------------------- sellers ------------------------------------
      setSellerVerification: (id, verification, note) => {
        const s = get();
        const seller = s.sellers.find((x) => x.id === id);
        if (!seller) return fail("Seller not found");
        set({ sellers: s.sellers.map((x) => (x.id === id ? { ...x, verification, verificationNote: note } : x)) });
        const now = new Date().toISOString();
        set((st) => ({
          notifications: [
            { id: uid("ntf"), userId: seller.id, kind: "system", title: `Seller account ${verification}`, message: verification === "verified" ? "Your seller account has been verified. You can now list products and submit auction requests." : note ?? `Your seller application was ${verification}.`, createdAt: now, read: false, link: "/seller" },
            ...st.notifications,
          ],
        }));
        get().addAudit(`Seller ${seller.name} marked ${verification}`, "Sellers", id);
        return ok(`${seller.name} marked as ${verification}`);
      },
      updateSeller: (id, patch) => {
        set((s) => ({ sellers: s.sellers.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
        get().addAudit(`Updated seller — ${patch.name ?? id}`, "Sellers", id);
        return ok("Seller updated");
      },

      // ------------------------- categories ---------------------------------
      saveCategory: (payload) => {
        const s = get();
        if (payload.id) {
          set({
            categories: s.categories.map((c) =>
              c.id === payload.id
                ? { ...c, name: payload.name, description: payload.description, image: payload.image || c.image, featured: payload.featured ?? c.featured, status: payload.status ?? c.status, slug: payload.slug || c.slug }
                : c,
            ),
          });
          get().addAudit(`Updated category — ${payload.name}`, "Categories", payload.id);
          return ok(`Category “${payload.name}” updated`);
        }
        const id = uid("cat");
        set({
          categories: [
            ...s.categories,
            { id, slug: payload.slug || slugify(payload.name), name: payload.name, description: payload.description, image: payload.image || "/images/auctions/art-easel-still.jpg", status: payload.status ?? "active", featured: payload.featured ?? false },
          ],
        });
        get().addAudit(`Added category — ${payload.name}`, "Categories", id);
        return ok(`Category “${payload.name}” added`, id);
      },
      deleteCategory: (id) => {
        const s = get();
        const cat = s.categories.find((c) => c.id === id);
        if (!cat) return fail("Category not found");
        const inUse = s.auctions.filter((a) => a.categoryId === id).length;
        if (inUse > 0) return fail(`Cannot delete — ${inUse} auction${inUse === 1 ? "" : "s"} still use this category`);
        set({ categories: s.categories.filter((c) => c.id !== id) });
        get().addAudit(`Deleted category — ${cat.name}`, "Categories", id);
        return ok(`Category “${cat.name}” deleted`);
      },
      toggleCategoryStatus: (id) => {
        const s = get();
        const cat = s.categories.find((c) => c.id === id);
        if (!cat) return fail("Category not found");
        const status = cat.status === "active" ? "hidden" : "active";
        set({ categories: s.categories.map((c) => (c.id === id ? { ...c, status } : c)) });
        get().addAudit(`Category ${cat.name} set to ${status}`, "Categories", id);
        return ok(`Category “${cat.name}” is now ${status === "active" ? "visible" : "hidden"}`);
      },

      // ------------------------- auctions -----------------------------------
      saveAuction: (payload) => {
        const s = get();
        const now = new Date();
        if (payload.id) {
          const existing = s.auctions.find((a) => a.id === payload.id);
          if (!existing) return fail("Auction not found");
          set({ auctions: s.auctions.map((a) => (a.id === payload.id ? { ...a, ...payload, id: a.id } as Auction : a)) });
          get().addAudit(`Updated auction ${existing.lotRef}`, "Auctions", payload.id);
          return ok(`Auction ${existing.lotRef} updated`, payload.id);
        }
        const id = uid("auc");
        const lotNo = 2430 + s.auctions.length + 1;
        const startAt = payload.startAt ?? new Date(now.getTime() + 24 * 3600_000).toISOString();
        const endAt = payload.endAt ?? new Date(new Date(startAt).getTime() + 7 * 24 * 3600_000).toISOString();
        const status = payload.status ?? "draft";
        const primaryImage = payload.images?.[0] || "/images/auctions/art-easel-still.jpg";
        const auction: Auction = {
          id,
          lotRef: `DAR-${lotNo}`,
          title: payload.title,
          subtitle: payload.subtitle ?? "Catalogue entry",
          description: payload.description ?? "",
          categoryId: payload.categoryId,
          sellerId: payload.sellerId,
          images: payload.images && payload.images.length ? payload.images : [primaryImage],
          startingPrice: payload.startingPrice ?? 10000,
          reservePrice: payload.reservePrice ?? payload.startingPrice ?? 10000,
          minIncrement: payload.minIncrement ?? 1000,
          currentBid: 0,
          bidCount: 0,
          startAt,
          endAt,
          status,
          outcome: null,
          winnerId: null,
          winningBid: null,
          condition: payload.condition ?? "As described",
          period: payload.period ?? "—",
          provenance: payload.provenance ?? "Provided by consignor.",
          dimensions: payload.dimensions ?? "—",
          specs: payload.specs ?? [{ label: "Period", value: payload.period ?? "—" }, { label: "Condition", value: payload.condition ?? "As described" }],
          terms: payload.terms ?? "Subject to Darbar Auctions Conditions of Sale. Buyer's premium 12% inclusive of GST. Payment due within 7 days of close.",
          shipping: payload.shipping ?? "Insured delivery arranged after cleared funds.",
          location: payload.location ?? "Mumbai, Maharashtra",
          featured: payload.featured ?? false,
          tags: payload.tags ?? ["New"],
          views: 0,
          watchers: 0,
          auctionType: payload.auctionType ?? ((payload.reservePrice ?? 0) > (payload.startingPrice ?? 0) ? "Reserve" : "No Reserve"),
          createdAt: now.toISOString(),
        };
        set({ auctions: [auction, ...s.auctions] });
        get().addAudit(`Created auction ${auction.lotRef} — ${auction.title}`, "Auctions", id);
        return ok(`Auction ${auction.lotRef} created`, id);
      },
      setAuctionStatus: (id, status) => {
        const s = get();
        const a = s.auctions.find((x) => x.id === id);
        if (!a) return fail("Auction not found");
        if (status === "live" && a.status === "draft" && new Date(a.startAt).getTime() > Date.now()) {
          // publishing a draft scheduled in the future → upcoming
          set({ auctions: s.auctions.map((x) => (x.id === id ? { ...x, status: "upcoming" } : x)) });
          get().addAudit(`Published auction ${a.lotRef} as upcoming`, "Auctions", id);
          return ok(`${a.lotRef} published — scheduled to open ${new Date(a.startAt).toLocaleString("en-IN")}`);
        }
        set({ auctions: s.auctions.map((x) => (x.id === id ? { ...x, status } : x)) });
        get().addAudit(`Auction ${a.lotRef} set to ${status}`, "Auctions", id);
        return ok(`${a.lotRef} is now ${status}`);
      },
      closeAuction: (id) => {
        const s = get();
        const a = s.auctions.find((x) => x.id === id);
        if (!a) return fail("Auction not found");
        if (a.status === "ended") return fail("This auction is already closed");
        const now = new Date().toISOString();
        if (a.status === "live" && new Date(a.endAt).getTime() > Date.now()) {
          // force-end now by setting endAt to the past, then settle via shared logic
          set({ auctions: s.auctions.map((x) => (x.id === id ? { ...x, endAt: now } : x)) });
          get().syncClock(Date.now() + 1);
          const closed = get().auctions.find((x) => x.id === id);
          return ok(closed?.outcome === "sold" ? `${a.lotRef} closed — sold to ${closed.winnerName ?? "highest bidder"}` : `${a.lotRef} closed — reserve not met, lot unsold`);
        }
        // close draft/upcoming/paused/cancelled/paused as unsold
        const auctionBids = s.bids.filter((b) => b.auctionId === id);
        const top = auctionBids.sort((x, y) => y.amount - x.amount)[0];
        const sold = a.status === "live" && top && top.amount >= a.reservePrice;
        const winner = sold && top ? s.users.find((u) => u.id === top.bidderId) : undefined;
        set({
          auctions: s.auctions.map((x) => (x.id === id ? { ...x, status: "ended", endAt: now, outcome: sold ? "sold" : "unsold", winnerId: sold && top ? top.bidderId : null, winnerName: winner?.name ?? null, winningBid: sold && top ? top.amount : null } : x)),
        });
        get().addAudit(`Closed auction ${a.lotRef}`, "Auctions", id);
        return ok(`${a.lotRef} closed`);
      },
      deleteAuction: (id) => {
        const s = get();
        const a = s.auctions.find((x) => x.id === id);
        if (!a) return fail("Auction not found");
        if (a.status === "live") return fail("Pause or cancel a live auction before deleting it");
        set({ auctions: s.auctions.filter((x) => x.id !== id), bids: s.bids.filter((b) => b.auctionId !== id) });
        get().addAudit(`Deleted auction ${a.lotRef}`, "Auctions", id);
        return ok(`Auction ${a.lotRef} deleted`);
      },
      toggleFeatured: (id) => {
        const s = get();
        const a = s.auctions.find((x) => x.id === id);
        if (!a) return;
        set({ auctions: s.auctions.map((x) => (x.id === id ? { ...x, featured: !x.featured } : x)) });
        get().addAudit(`${a.featured ? "Removed" : "Added"} ${a.lotRef} ${a.featured ? "from" : "to"} homepage featured lots`, "CMS", id);
      },

      // ------------------------- bids ---------------------------------------
      retractBid: (bidId) => {
        const s = get();
        const bid = s.bids.find((b) => b.id === bidId);
        if (!bid) return fail("Bid not found");
        if (bid.status === "retracted") return fail("Bid already retracted");
        const auctionBids = s.bids.filter((b) => b.auctionId === bid.auctionId && b.status !== "retracted" && b.id !== bidId).sort((x, y) => y.amount - x.amount);
        const nextTop = auctionBids[0];
        const auctions = s.auctions.map((a) => {
          if (a.id !== bid.auctionId) return a;
          return {
            ...a,
            bidCount: Math.max(0, a.bidCount - 1),
            currentBid: nextTop ? nextTop.amount : a.startingPrice,
          };
        });
        const bids = s.bids.map((b) => {
          if (b.id === bidId) return { ...b, status: "retracted" as const };
          if (b.auctionId === bid.auctionId && b.status !== "retracted") {
            if (nextTop && b.id === nextTop.id && s.auctions.find((a) => a.id === bid.auctionId)?.status === "live") return { ...b, status: "leading" as const };
            if (b.status === "leading") return { ...b, status: "outbid" as const };
          }
          return b;
        });
        set({ auctions, bids });
        get().addAudit(`Retracted bid ${bid.id} on auction ${bid.auctionId}`, "Bids", bid.auctionId);
        return ok(`Bid of ${formatInr(bid.amount)} by ${bid.bidderName} retracted`);
      },

      // ------------------------- requests -----------------------------------
      submitRequest: (payload) => {
        const s = get();
        if (s.session?.kind !== "seller") return fail("Sign in as a seller to submit auction requests");
        const seller = s.sellers.find((x) => x.id === s.session!.id);
        if (!seller) return fail("Seller account not found");
        if (seller.verification !== "verified") return fail("Your seller account must be verified before submitting requests");
        const req: AuctionRequest = {
          ...payload,
          id: uid("req"),
          ref: `AR-${2015 + s.requests.length}`,
          sellerId: seller.id,
          status: "pending",
          submittedAt: new Date().toISOString(),
        };
        set({
          requests: [req, ...s.requests],
          activity: [activityItem("auction", `Auction request ${req.ref} submitted — ${req.title}`, new Date().toISOString()), ...s.activity].slice(0, 80),
        });
        get().addAudit(`Submitted auction request ${req.ref} — ${req.title}`, "Auction Requests", req.id);
        return ok(`Request ${req.ref} submitted for specialist review`, req.id);
      },
      reviewRequest: (id, decision, note) => {
        const s = get();
        const req = s.requests.find((r) => r.id === id);
        if (!req) return fail("Request not found");
        const now = new Date().toISOString();
        set({ requests: s.requests.map((r) => (r.id === id ? { ...r, status: decision, reviewNote: note } : r)) });
        set((st) => ({
          notifications: [
            { id: uid("ntf"), userId: req.sellerId, kind: "auction", title: `Auction request ${req.ref} ${decision.replace("_", " ")}`, message: note || `Your request “${req.title}” was ${decision}.`, createdAt: now, read: false, link: "/seller/requests" },
            ...st.notifications,
          ],
        }));
        get().addAudit(`Auction request ${req.ref} ${decision}`, "Auction Requests", id);
        return ok(`Request ${req.ref} marked ${decision.replace("_", " ")}`);
      },
      convertRequestToAuction: (requestId) => {
        const s = get();
        const req = s.requests.find((r) => r.id === requestId);
        if (!req) return fail("Request not found");
        if (req.status !== "approved") return fail("Approve the request before converting it to an auction");
        const id = uid("auc");
        const lotNo = 2430 + s.auctions.length + 1;
        const startAt = req.desiredStartAt;
        const endAt = new Date(new Date(startAt).getTime() + 7 * 24 * 3600_000).toISOString();
        const cat = s.categories.find((c) => c.id === req.categoryId);
        const auction: Auction = {
          id, lotRef: `DAR-${lotNo}`, title: req.title, subtitle: `${cat?.name ?? "Catalogue"} · From seller request ${req.ref}`,
          description: req.description, categoryId: req.categoryId, sellerId: req.sellerId, images: [req.image, req.image.replace(".jpg", "-v2.jpg")],
          startingPrice: req.startingPrice, reservePrice: req.reservePrice, minIncrement: suggestedIncrementFor(req.startingPrice),
          currentBid: 0, bidCount: 0, startAt, endAt, status: "upcoming", outcome: null, winnerId: null, winningBid: null,
          condition: req.condition, period: "As described", provenance: "Provided by consignor; reviewed by the auction desk.",
          dimensions: "See catalogue note", specs: [{ label: "Condition", value: req.condition }, { label: "Source", value: `Seller request ${req.ref}` }],
          terms: "Subject to Darbar Auctions Conditions of Sale. Buyer's premium 12% inclusive of GST.",
          shipping: "Insured delivery arranged after cleared funds.", location: "Mumbai, Maharashtra", featured: false,
          tags: ["New Listing"], views: 0, watchers: 0, auctionType: req.reservePrice > req.startingPrice ? "Reserve" : "No Reserve", createdAt: new Date().toISOString(),
        };
        set({ auctions: [auction, ...s.auctions], requests: s.requests.map((r) => (r.id === requestId ? { ...r, status: "approved", reviewNote: `${req.reviewNote ?? ""} Converted to ${auction.lotRef}.`.trim() } : r)) });
        get().addAudit(`Converted request ${req.ref} into auction ${auction.lotRef}`, "Auctions", id);
        return ok(`Created auction ${auction.lotRef} from ${req.ref}`, id);
      },

      // ------------------------- products -----------------------------------
      saveProduct: (payload) => {
        const s = get();
        if (payload.id) {
          set({ products: s.products.map((p) => (p.id === payload.id ? { ...p, ...payload, id: p.id } as Product : p)) });
          return ok("Product updated");
        }
        const product: Product = {
          id: uid("prd"), ref: `PRD-${1000 + s.products.length + 1}`, sellerId: payload.sellerId, title: payload.title,
          categoryId: payload.categoryId, description: payload.description ?? "", condition: payload.condition ?? "Good",
          images: payload.images && payload.images.length ? payload.images : ["/images/auctions/art-easel-still.jpg"],
          status: payload.status ?? "draft", createdAt: new Date().toISOString(), estimate: payload.estimate ?? 0,
        };
        set({ products: [product, ...s.products] });
        get().addAudit(`Added product — ${product.title}`, "Products", product.id);
        return ok(`Product “${product.title}” saved`, product.id);
      },
      deleteProduct: (id) => {
        set((s) => ({ products: s.products.filter((p) => p.id !== id) }));
        return ok("Product deleted");
      },
      setProductStatus: (id, status) => set((s) => ({ products: s.products.map((p) => (p.id === id ? { ...p, status } : p)) })),

      // ------------------------- CMS ----------------------------------------
      saveBanner: (payload) => {
        const s = get();
        if (payload.id) {
          set({ cms: { ...s.cms, banners: s.cms.banners.map((b) => (b.id === payload.id ? { ...b, ...payload, id: b.id } as CmsBanner : b)) } });
          get().addAudit(`Updated banner — ${payload.title}`, "CMS", payload.id);
          return ok("Banner updated");
        }
        const banner: CmsBanner = {
          id: uid("banner"), title: payload.title, subtitle: payload.subtitle ?? "", eyebrow: payload.eyebrow ?? "Featured",
          ctaLabel: payload.ctaLabel ?? "Explore", ctaHref: payload.ctaHref ?? "/auctions", image: payload.image ?? "/images/hero/hero-main.jpg",
          active: payload.active ?? true, placement: payload.placement ?? "Homepage Hero",
        };
        set({ cms: { ...s.cms, banners: [banner, ...s.cms.banners] } });
        get().addAudit(`Added banner — ${banner.title}`, "CMS", banner.id);
        return ok("Banner added", banner.id);
      },
      deleteBanner: (id) => {
        set((s) => ({ cms: { ...s.cms, banners: s.cms.banners.filter((b) => b.id !== id) } }));
        get().addAudit("Deleted banner", "CMS", id);
      },
      toggleBanner: (id) =>
        set((s) => ({ cms: { ...s.cms, banners: s.cms.banners.map((b) => (b.id === id ? { ...b, active: !b.active } : b)) } })),
      setFeaturedIds: (ids) => {
        set((s) => ({ cms: { ...s.cms, featuredIds: ids } }));
        get().addAudit(`Updated homepage featured auctions (${ids.length} lots)`, "CMS");
      },
      savePage: (payload) => {
        const s = get();
        if (payload.id) {
          set({ cms: { ...s.cms, pages: s.cms.pages.map((p) => (p.id === payload.id ? { ...p, ...payload, id: p.id, updatedAt: new Date().toISOString() } as CmsPage : p)) } });
          get().addAudit(`Updated page — ${payload.title}`, "CMS", payload.id);
          return ok(`Page “${payload.title}” saved`);
        }
        const page: CmsPage = {
          id: uid("page"), slug: payload.slug, title: payload.title, excerpt: payload.excerpt ?? "", body: payload.body,
          status: payload.status ?? "draft", updatedAt: new Date().toISOString(),
        };
        set({ cms: { ...s.cms, pages: [page, ...s.cms.pages] } });
        get().addAudit(`Created page — ${page.title}`, "CMS", page.id);
        return ok(`Page “${page.title}” created`, page.id);
      },
      deletePage: (id) => set((s) => ({ cms: { ...s.cms, pages: s.cms.pages.filter((p) => p.id !== id) } })),
      saveFaq: (payload) => {
        const s = get();
        if (payload.id) {
          set({ cms: { ...s.cms, faqs: s.cms.faqs.map((f) => (f.id === payload.id ? { ...f, ...payload, id: f.id } as Faq : f)) } });
          return ok("FAQ updated");
        }
        const faq: Faq = { id: uid("faq"), question: payload.question, answer: payload.answer, category: payload.category ?? "Buying", published: payload.published ?? true };
        set({ cms: { ...s.cms, faqs: [faq, ...s.cms.faqs] } });
        get().addAudit(`Added FAQ — ${faq.question}`, "CMS", faq.id);
        return ok("FAQ added", faq.id);
      },
      deleteFaq: (id) => set((s) => ({ cms: { ...s.cms, faqs: s.cms.faqs.filter((f) => f.id !== id) } })),
      toggleFaqPublished: (id) => set((s) => ({ cms: { ...s.cms, faqs: s.cms.faqs.map((f) => (f.id === id ? { ...f, published: !f.published } : f)) } })),
      toggleHomeSection: (id) => {
        set((s) => ({ cms: { ...s.cms, sections: s.cms.sections.map((sec) => (sec.id === id ? { ...sec, visible: !sec.visible } : sec)) } }));
        get().addAudit("Toggled homepage section visibility", "CMS", id);
      },
      moveHomeSection: (id, dir) =>
        set((s) => {
          const sorted = [...s.cms.sections].sort((a, b) => a.order - b.order);
          const idx = sorted.findIndex((x) => x.id === id);
          const swap = idx + dir;
          if (idx < 0 || swap < 0 || swap >= sorted.length) return s;
          [sorted[idx], sorted[swap]] = [sorted[swap], sorted[idx]];
          return { cms: { ...s.cms, sections: sorted.map((sec, i) => ({ ...sec, order: i + 1 })) } };
        }),
      sendAnnouncement: (payload) => {
        const s = get();
        const actor = getActorName(s);
        const ann: Announcement = {
          id: uid("ann"), ...payload, sentAt: new Date().toISOString(), sentBy: actor,
          recipients: payload.audience === "Sellers" ? s.sellers.length : payload.audience === "Staff" ? s.staff.length : s.users.length,
        };
        set({
          cms: { ...s.cms, announcements: [ann, ...s.cms.announcements] },
          notifications: [
            ...(payload.audience === "Sellers" ? s.sellers.map((sl) => sl.id) : payload.audience === "Staff" ? [] : payload.audience === "Bidders" ? s.users.map((u) => u.id) : [...s.users.map((u) => u.id), ...s.sellers.map((sl) => sl.id)]).map((uidTarget) => ({
              id: uid("ntf"), userId: uidTarget, kind: "system" as const, title: payload.title, message: payload.message, createdAt: new Date().toISOString(), read: false,
            })),
            ...s.notifications,
          ],
        });
        get().addAudit(`Sent announcement — ${payload.title} to ${payload.audience}`, "Notifications", ann.id);
        return ok(`Announcement sent to ${ann.recipients} recipients`, ann.id);
      },
      subscribeNewsletter: (email) => {
        const s = get();
        const clean = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return fail("Enter a valid email address");
        if (s.cms.subscribers.includes(clean)) return ok("You're already on the list — see you at the next sale");
        set({ cms: { ...s.cms, subscribers: [clean, ...s.cms.subscribers] } });
        get().addAudit(`Newsletter subscription — ${clean}`, "CMS");
        return ok("Subscribed — catalogue previews will arrive in your inbox");
      },

      // ------------------------- roles & settings ---------------------------
      saveRole: (payload) => {
        const s = get();
        if (payload.id) {
          set({ roles: s.roles.map((r) => (r.id === payload.id ? { ...r, ...payload, id: r.id } as RoleDef : r)) });
          get().addAudit(`Updated role — ${payload.name}`, "Roles & Permissions", payload.id);
          return ok(`Role “${payload.name}” saved`);
        }
        const role: RoleDef = { id: uid("role"), name: payload.name, description: payload.description, system: false, permissions: payload.permissions ?? [] };
        set({ roles: [...s.roles, role] });
        get().addAudit(`Created role — ${role.name}`, "Roles & Permissions", role.id);
        return ok(`Role “${role.name}” created`, role.id);
      },
      deleteRole: (id) => {
        const s = get();
        const r = s.roles.find((x) => x.id === id);
        if (!r) return fail("Role not found");
        if (r.system) return fail("System roles cannot be deleted");
        set({ roles: s.roles.filter((x) => x.id !== id), staff: s.staff.map((m) => (m.roleId === id ? { ...m, roleId: "role-auction-manager" } : m)) });
        get().addAudit(`Deleted role — ${r.name}`, "Roles & Permissions", id);
        return ok(`Role “${r.name}” deleted`);
      },
      toggleRolePermission: (roleId, permission) => {
        set((s) => ({
          roles: s.roles.map((r) => {
            if (r.id !== roleId) return r;
            if (r.id === "role-super-admin") return r; // super admin always retains full access
            const has = r.permissions.includes(permission);
            return { ...r, permissions: has ? r.permissions.filter((p) => p !== permission) : [...r.permissions, permission] };
          }),
        }));
        get().addAudit(`Toggled permission ${permission}`, "Roles & Permissions", roleId);
      },
      updateSettings: (section, patch) => {
        set((s) => ({ settings: { ...s.settings, [section]: { ...s.settings[section], ...patch } } }));
        get().addAudit(`Updated ${section} settings`, "Settings");
      },

      // ------------------------- tickets ------------------------------------
      replyTicket: (id, message, author) =>
        set((s) => ({
          tickets: s.tickets.map((t) => (t.id === id ? { ...t, status: t.status === "open" ? "in_progress" : t.status, replies: [...t.replies, { author, message, at: new Date().toISOString() }] } : t)),
        })),
      setTicketStatus: (id, status) => {
        set((s) => ({ tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)) }));
        get().addAudit(`Support ticket marked ${status}`, "Help & Support", id);
      },

      // ------------------------- ui -----------------------------------------
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setBidderView: (v) => set({ bidderView: v }),

      // internal helper exposed on store
      addAudit: (action, module, target) => {
        const s = get();
        const actor = getActor(s);
        const log: AuditLog = {
          id: uid("aud"), actorId: actor.id, actorName: actor.name, role: actor.role, action, module,
          at: new Date().toISOString(), ip: actor.ip, target,
        };
        set({ auditLogs: [log, ...s.auditLogs].slice(0, 300) });
      },
    }),
    {
      name: STORAGE_KEY,
      version: STATE_VERSION,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        session: state.session, seededAt: state.seededAt, users: state.users, staff: state.staff, sellers: state.sellers,
        categories: state.categories, auctions: state.auctions, bids: state.bids, transactions: state.transactions,
        orders: state.orders, disputes: state.disputes, notifications: state.notifications, auditLogs: state.auditLogs,
        products: state.products, requests: state.requests, cms: state.cms, settings: state.settings, tickets: state.tickets,
        activity: state.activity, watchlist: state.watchlist, roles: state.roles, sidebarCollapsed: state.sidebarCollapsed,
        bidderView: state.bidderView,
      }),
      migrate: (persisted, version) => {
        if (version !== STATE_VERSION) {
          // Fresh seed for incompatible saved state
          const fresh = buildSeed(Date.now());
          return { ...fresh, session: null, seededAt: Date.now(), roles: buildInitialRoles(), hydrated: true } as unknown as AppStore;
        }
        return persisted as AppStore;
      },
    },
  ),
);

// ---------------------------------------------------------------------------
// Internal utilities (typed loosely to avoid circular references in actions)
// ---------------------------------------------------------------------------
interface ActorInfo { id: string; name: string; role: string; ip: string }

function getActor(s: AppStore): ActorInfo {
  if (s.session?.kind === "staff") {
    const m = s.staff.find((x) => x.id === s.session!.id);
    if (m) return { id: m.id, name: m.name, role: s.roles.find((r) => r.id === m.roleId)?.name ?? roleLabel(m.role), ip: "103.21.58.14" };
    return { id: "system", name: "System", role: "System", ip: "127.0.0.1" };
  }
  if (s.session?.kind === "seller") {
    const sl = s.sellers.find((x) => x.id === s.session!.id);
    if (sl) return { id: sl.id, name: sl.ownerName, role: "Seller", ip: "49.36.180.22" };
  }
  if (s.session?.kind === "bidder") {
    const u = s.users.find((x) => x.id === s.session!.id);
    if (u) return { id: u.id, name: u.name, role: "Bidder", ip: "152.58.44.9" };
  }
  return { id: "guest", name: "Guest", role: "Guest", ip: "0.0.0.0" };
}

function getActorName(s: AppStore) {
  return getActor(s).name;
}

function roleLabel(role: StaffMember["role"]) {
  return role === "super_admin" ? "Super Admin" : role === "admin" ? "Admin" : "Auction Manager";
}

function formatInr(n: number) {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n)}`;
}

function suggestedIncrementFor(amount: number) {
  if (amount < 10000) return 500;
  if (amount < 50000) return 1000;
  if (amount < 100000) return 2500;
  if (amount < 500000) return 10000;
  if (amount < 2000000) return 25000;
  if (amount < 10000000) return 50000;
  return 100000;
}

export const PERMISSION_KEYS = ALL_PERMISSION_KEYS;

// Convenience selector hooks
export function useHydrated() {
  return useAppStore((s) => s.hydrated);
}

export function useCurrencyCode() {
  return useAppStore((s) => s.settings.locale.currency);
}

export type { VerificationStatus };
