"use client";

import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { Role, Seller, StaffMember, User } from "@/types";

export interface CurrentActor {
  id: string;
  kind: "staff" | "seller" | "bidder" | "guest";
  name: string;
  email: string;
  role: Role;
  roleLabel: string;
  roleId?: string;
  permissions: string[];
  staff?: StaffMember;
  seller?: Seller;
  user?: User;
  hue: number;
}

export function useCurrentActor(): CurrentActor {
  const session = useAppStore((s) => s.session);
  const staff = useAppStore((s) => s.staff);
  const sellers = useAppStore((s) => s.sellers);
  const users = useAppStore((s) => s.users);
  const roles = useAppStore((s) => s.roles);

  return useMemo<CurrentActor>(() => {
    if (session?.kind === "staff") {
      const m = staff.find((x) => x.id === session.id);
      if (m) {
        const role = roles.find((r) => r.id === m.roleId);
        const roleKey: Role = m.role;
        return {
          id: m.id, kind: "staff", name: m.name, email: m.email, role: roleKey,
          roleLabel: role?.name ?? (roleKey === "super_admin" ? "Super Admin" : roleKey === "admin" ? "Admin" : "Auction Manager"),
          roleId: m.roleId, permissions: role?.permissions ?? [], staff: m, hue: m.hue,
        };
      }
    }
    if (session?.kind === "seller") {
      const sl = sellers.find((x) => x.id === session.id);
      if (sl) {
        return {
          id: sl.id, kind: "seller", name: sl.name, email: sl.email, role: "seller", roleLabel: "Seller / Auctioneer",
          permissions: ["seller.dashboard"], seller: sl, hue: sl.hue,
        };
      }
    }
    if (session?.kind === "bidder") {
      const u = users.find((x) => x.id === session.id);
      if (u) {
        return {
          id: u.id, kind: "bidder", name: u.name, email: u.email, role: "bidder", roleLabel: "Registered Bidder",
          permissions: ["bidder.dashboard"], user: u, hue: u.hue,
        };
      }
    }
    return { id: "guest", kind: "guest", name: "Guest", email: "", role: "bidder", roleLabel: "Guest", permissions: [], hue: 220 };
  }, [session, staff, sellers, users, roles]);
}

export function hasPermission(actor: CurrentActor, permission: string) {
  if (actor.kind !== "staff") return false;
  if (actor.role === "super_admin") return true;
  return actor.permissions.includes(permission);
}

export function usePermission(permission: string) {
  const actor = useCurrentActor();
  return hasPermission(actor, permission);
}
