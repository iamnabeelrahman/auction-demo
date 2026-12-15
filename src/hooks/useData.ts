"use client";

import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { Auction, Bid, Order, Transaction, User } from "@/types";

export function useCurrency() {
  return useAppStore((s) => s.settings.locale.currency);
}

export function useAuction(id: string | undefined) {
  return useAppStore((s) => s.auctions.find((a) => a.id === id));
}

export function useAuctionBids(auctionId: string | undefined): Bid[] {
  const bids = useAppStore((s) => s.bids);
  return useMemo(
    () => bids.filter((b) => b.auctionId === auctionId).sort((a, b) => +new Date(b.placedAt) - +new Date(a.placedAt)),
    [bids, auctionId],
  );
}

export interface BidderAuctionSummary {
  auction: Auction;
  myBids: Bid[];
  myHighest: number;
  isLeading: boolean;
  status: "leading" | "outbid" | "won" | "lost" | "ended";
}

export function useBidderSummary(userId: string | undefined) {
  const auctions = useAppStore((s) => s.auctions);
  const bids = useAppStore((s) => s.bids);
  return useMemo(() => {
    if (!userId) return { rows: [] as BidderAuctionSummary[], bids: [] as Bid[] };
    const mine = bids.filter((b) => b.bidderId === userId && b.status !== "retracted");
    const byAuction = new Map<string, Bid[]>();
    for (const b of mine) {
      const list = byAuction.get(b.auctionId) ?? [];
      list.push(b);
      byAuction.set(b.auctionId, list);
    }
    const rows: BidderAuctionSummary[] = [];
    for (const [auctionId, list] of byAuction) {
      const auction = auctions.find((a) => a.id === auctionId);
      if (!auction) continue;
      const sorted = [...list].sort((a, b) => b.amount - a.amount);
      const myHighest = sorted[0].amount;
      const isLeading = auction.status === "live" && auction.currentBid === myHighest;
      let status: BidderAuctionSummary["status"];
      if (auction.status === "live") status = isLeading ? "leading" : "outbid";
      else if (auction.status === "ended") status = auction.winnerId === userId ? "won" : "lost";
      else status = "ended";
      rows.push({ auction, myBids: sorted, myHighest, isLeading, status });
    }
    rows.sort((a, b) => +new Date(b.myBids[0].placedAt) - +new Date(a.myBids[0].placedAt));
    return { rows, bids: mine };
  }, [auctions, bids, userId]);
}

export function useUserOrders(userId: string | undefined): Order[] {
  const orders = useAppStore((s) => s.orders);
  return useMemo(() => orders.filter((o) => o.buyerId === userId).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [orders, userId]);
}

export function useUserTransactions(userId: string | undefined): Transaction[] {
  const transactions = useAppStore((s) => s.transactions);
  return useMemo(() => transactions.filter((t) => t.userId === userId).sort((a, b) => +new Date(b.date) - +new Date(a.date)), [transactions, userId]);
}

export function useUserWatchlist(userId: string | undefined): Auction[] {
  const watchlist = useAppStore((s) => s.watchlist);
  const auctions = useAppStore((s) => s.auctions);
  return useMemo(() => {
    if (!userId) return [];
    const ids = watchlist[userId] ?? [];
    return ids.map((id) => auctions.find((a) => a.id === id)).filter((a): a is Auction => Boolean(a));
  }, [watchlist, auctions, userId]);
}

export function findUserById(users: User[], id: string | null | undefined) {
  return users.find((u) => u.id === id);
}
