"use client";

import * as React from "react";
import { AuctionsManager } from "@/app/seller/auctions/page";

export default function AdminAuctionsPage() {
  return (
    <React.Suspense fallback={null}>
      <AuctionsManager />
    </React.Suspense>
  );
}
