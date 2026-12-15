import { cookies } from "next/headers";
import { verifyToken, OWNER_TOKEN_NAME, ADMIN_TOKEN_NAME } from "@/lib/auth/jwt";

export interface OwnerScopedSession {
  userId: string;
  role: "owner" | "venue_staff";
  name: string;
  email: string;
  ownerId: string;
  venueIds: string[];
}

/** Owner + venue_staff (scope assignedVenueIds). */
export async function requireOwnerScope(): Promise<OwnerScopedSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(OWNER_TOKEN_NAME)?.value;
  if (!token) return null;
  const s = await verifyToken(token);
  if (!s || !s.ownerId) return null;
  if (s.role === "owner") {
    return { userId: s.userId, role: "owner", name: s.name, email: s.email, ownerId: s.ownerId, venueIds: [] };
  }
  if (s.role === "venue_staff") {
    const vids = s.assignedVenueIds ?? [];
    return { userId: s.userId, role: "venue_staff", name: s.name, email: s.email, ownerId: s.ownerId, venueIds: vids };
  }
  return null;
}

/** Owner saja — venue_staff ditolak (payout, analitik). */
export async function requireOwnerOnly(): Promise<OwnerScopedSession | null> {
  const s = await requireOwnerScope();
  return s && s.role === "owner" ? s : null;
}

export type AdminRole = "ops_admin" | "superadmin" | "staff";

/** Admin portal: ops_admin vs superadmin vs staff (legacy 'admin'/'super_admin' dipetakan). */
export async function requireAdminRole(): Promise<{ userId: string; role: AdminRole; name: string; email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_TOKEN_NAME)?.value;
  if (!token) return null;
  const s = await verifyToken(token);
  if (!s) return null;
  if (s.role === "superadmin" || s.role === "super_admin") {
    return { userId: s.userId, role: "superadmin", name: s.name, email: s.email };
  }
  if (s.role === "staff") {
    return { userId: s.userId, role: "staff", name: s.name, email: s.email };
  }
  if (s.role === "ops_admin" || s.role === "admin") {
    return { userId: s.userId, role: "ops_admin", name: s.name, email: s.email };
  }
  return null;
}

/** Admin yang boleh melakukan mutasi operasional (ops_admin / superadmin, menolak staff read-only). */
export async function requireAdminMutation(): Promise<{ userId: string; role: "ops_admin" | "superadmin"; name: string; email: string } | null> {
  const s = await requireAdminRole();
  if (!s || s.role === "staff") return null;
  return { userId: s.userId, role: s.role, name: s.name, email: s.email };
}

/** Hanya superadmin (payout final 'paid', komisi global). */
export async function requireSuperadmin(): Promise<{ userId: string; name: string; email: string } | null> {
  const s = await requireAdminRole();
  return s && s.role === "superadmin" ? s : null;
}
