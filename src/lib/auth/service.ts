/**
 * Auth Service — backed by DatabaseAdapter (PostgreSQL or Mock)
 *
 * Admin accounts are seeded in the database.
 * Customer accounts persist in the database.
 *
 * Demo admin accounts:
 *   - admin@lapabook.id / Admin123!@# (Super Admin)
 *   - owner@lapabook.id / Owner123!@# (Owner/Venue Admin)
 *
 * Owner registration flow:
 *   1. Owner registers via /api/auth/owner/register → creates AdminUser + VenueOwner (pending_review)
 *   2. Super admin approves via /api/admin/owners/[id]/approve
 *   3. Owner logs in via /api/auth/owner/login → gets owner_auth_token cookie
 */

import type { AdminUser, Customer, CustomerPublic } from "@/lib/types/domain";
import { hashPassword, verifyPassword } from "@/lib/auth/jwt";
import { getDatabaseAdapter } from "@/lib/adapters";

// ─── Admin Auth ──────────────────────────────────────────────────────────────

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<AdminUser | null> {
  const adapter = getDatabaseAdapter();
  const admin = await adapter.authenticateAdmin(email, password);
  if (!admin) return null;
  if (!verifyPassword(password, admin.passwordHash)) return null;

  // Isolasi Portal: akun venue_owner tidak boleh masuk ke portal admin Lapabook
  const linkedOwner = await adapter.getVenueOwnerByAdminId(admin.id).catch(() => null);
  if (linkedOwner && admin.role === "admin") {
    return null;
  }

  return admin;
}

export async function getAdminById(id: string): Promise<AdminUser | null> {
  const adapter = getDatabaseAdapter();
  return adapter.getAdminById(id);
}

export async function getAllAdmins(): Promise<AdminUser[]> {
  const adapter = getDatabaseAdapter();
  // If adapter has getAllAdmins, use it; otherwise fall back to getAdminById for known IDs
  if ("getAllAdmins" in adapter && typeof adapter.getAllAdmins === "function") {
    return (adapter as { getAllAdmins: () => Promise<AdminUser[]> }).getAllAdmins();
  }
  // Fallback: return seeded admins
  const knownIds = ["admin-1", "owner-1"];
  const admins: AdminUser[] = [];
  for (const id of knownIds) {
    const admin = await adapter.getAdminById(id);
    if (admin) admins.push(admin);
  }
  return admins;
}

// ─── Customer Auth ───────────────────────────────────────────────────────────

export async function registerCustomer(data: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<CustomerPublic> {
  const adapter = getDatabaseAdapter();
  // Check if email already exists
  const existing = await adapter.getCustomerByEmail(data.email);
  if (existing) throw new Error("Email sudah terdaftar");

  const passwordHash = hashPassword(data.password);
  return adapter.registerCustomer({
    name: data.name,
    email: data.email,
    phone: data.phone,
    passwordHash,
  });
}

export async function authenticateCustomer(
  email: string,
  password: string
): Promise<CustomerPublic | null> {
  const adapter = getDatabaseAdapter();
  // Get full customer with passwordHash for verification
  const customer = await adapter.getCustomerByEmail(email);
  if (!customer || !customer.isActive) return null;
  if (!verifyPassword(password, customer.passwordHash)) return null;

  // Update last login
  if ("updateCustomerLastLogin" in adapter && typeof adapter.updateCustomerLastLogin === "function") {
    await (adapter as { updateCustomerLastLogin: (id: string) => Promise<void> }).updateCustomerLastLogin(customer.id);
  }

  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    avatar: customer.avatar,
    loyaltyPoints: customer.loyaltyPoints,
    loyaltyTier: getLoyaltyTier(customer.loyaltyPoints),
    totalSpent: customer.totalSpent,
    memberSince: customer.memberSince,
  };
}

export async function getCustomerById(id: string): Promise<CustomerPublic | null> {
  const adapter = getDatabaseAdapter();
  return adapter.getCustomerById(id);
}

export async function getCustomerByEmail(email: string): Promise<Customer | null> {
  const adapter = getDatabaseAdapter();
  return adapter.getCustomerByEmail(email);
}

export async function authenticateOrRegisterGoogleCustomer(data: {
  email: string;
  name: string;
  avatar?: string;
}): Promise<CustomerPublic> {
  const adapter = getDatabaseAdapter();
  const email = data.email.toLowerCase().trim();
  const existing = await adapter.getCustomerByEmail(email);

  if (existing) {
    if (!existing.isActive) {
      throw new Error("Akun Anda dinonaktifkan");
    }
    if ("updateCustomerLastLogin" in adapter && typeof adapter.updateCustomerLastLogin === "function") {
      await (adapter as { updateCustomerLastLogin: (id: string) => Promise<void> }).updateCustomerLastLogin(existing.id);
    }
    return {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      phone: existing.phone,
      avatar: existing.avatar || data.avatar,
      loyaltyPoints: existing.loyaltyPoints,
      loyaltyTier: getLoyaltyTier(existing.loyaltyPoints),
      totalSpent: existing.totalSpent,
      memberSince: existing.memberSince,
    };
  }

  return adapter.registerCustomer({
    name: data.name.trim() || email.split("@")[0],
    email,
    phone: "",
    passwordHash: hashPassword(crypto.randomUUID()),
  });
}

// ─── Loyalty Points ──────────────────────────────────────────────────────────

export async function addLoyaltyPoints(
  customerId: string,
  points: number,
  bookingId: string | undefined,
  description: string
): Promise<{ id: string; newBalance: number }> {
  const adapter = getDatabaseAdapter();
  const tx = await adapter.addLoyaltyPoints(customerId, points, bookingId, description, "earned");
  const customer = await adapter.getCustomerById(customerId);
  return { id: tx.id, newBalance: customer?.loyaltyPoints ?? 0 };
}

export async function getCustomerLoyaltyBalance(customerId: string): Promise<number> {
  const adapter = getDatabaseAdapter();
  const customer = await adapter.getCustomerById(customerId);
  return customer?.loyaltyPoints ?? 0;
}

export async function deductLoyaltyPoints(
  customerId: string,
  points: number,
  description: string
): Promise<{ id: string; newBalance: number }> {
  const adapter = getDatabaseAdapter();
  const customer = await adapter.getCustomerById(customerId);
  if (!customer) throw new Error("Customer not found");
  if (customer.loyaltyPoints < points) throw new Error("Poin tidak mencukupi");

  const tx = await adapter.addLoyaltyPoints(customerId, -points, undefined, description, "redeemed");
  const updated = await adapter.getCustomerById(customerId);
  return { id: tx.id, newBalance: updated?.loyaltyPoints ?? 0 };
}

// ─── Customer Management ─────────────────────────────────────────────────────

export async function getAllCustomers(): Promise<CustomerPublic[]> {
  const adapter = getDatabaseAdapter();
  if ("getAllCustomers" in adapter && typeof adapter.getAllCustomers === "function") {
    return (adapter as { getAllCustomers: () => Promise<CustomerPublic[]> }).getAllCustomers();
  }
  return [];
}

export async function getCustomerStats(): Promise<{
  totalCustomers: number;
  totalLoyaltyPointsIssued: number;
  tierBreakdown: Record<string, number>;
}> {
  const customers = await getAllCustomers();
  const tierBreakdown: Record<string, number> = { bronze: 0, silver: 0, gold: 0, platinum: 0 };

  for (const c of customers) {
    const tier = getLoyaltyTier(c.loyaltyPoints);
    tierBreakdown[tier] = (tierBreakdown[tier] || 0) + 1;
  }

  return {
    totalCustomers: customers.length,
    totalLoyaltyPointsIssued: customers.reduce((sum, c) => sum + c.loyaltyPoints, 0),
    tierBreakdown,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getLoyaltyTier(points: number): string {
  if (points >= 10000) return "platinum";
  if (points >= 5000) return "gold";
  if (points >= 2000) return "silver";
  return "bronze";
}

// ─── Owner Auth ──────────────────────────────────────────────────────────────

export async function registerOwner(data: {
  name: string;
  email: string;
  phone: string;
  password: string;
  businessName: string;
  picName: string;
}): Promise<{ adminId: string; ownerId: string }> {
  const adapter = getDatabaseAdapter();

  // Check email uniqueness
  const existingAdmin = await adapter.authenticateAdmin(data.email, "__check__").catch(() => null);
  if (existingAdmin) throw new Error("Email sudah terdaftar");

  const passwordHash = hashPassword(data.password);
  const adminId = `owner-${Date.now()}`;
  const ownerId = `vo-${Date.now()}`;

  // Create admin user with owner role
  await adapter.createAdmin({
    id: adminId,
    username: data.email.split("@")[0],
    name: data.name,
    email: data.email,
    passwordHash,
    role: "admin",
    isActive: true,
  });

  // Create venue owner record
  await adapter.createVenueOwner({
    id: ownerId,
    adminId,
    businessName: data.businessName,
    picName: data.picName,
    phone: data.phone,
    email: data.email,
    status: "pending_review",
  });

  return { adminId, ownerId };
}

export class OwnerStatusError extends Error {
  constructor(message: string, public readonly status: string) {
    super(message);
    this.name = "OwnerStatusError";
  }
}

export async function authenticateOwner(
  email: string,
  password: string,
): Promise<{ admin: AdminUser; ownerId: string } | null> {
  const adapter = getDatabaseAdapter();
  const admin = await adapter.authenticateAdmin(email, password);
  if (!admin) return null;
  if (!verifyPassword(password, admin.passwordHash)) return null;

  // Check if this admin has a venue owner record
  const owner = await adapter.getVenueOwnerByAdminId(admin.id);
  if (!owner) return null;

  // Only allow active owners
  if (owner.status !== "active") {
    const labelMap: Record<string, string> = {
      pending_review: "Akun owner masih menunggu persetujuan tim Lapabook.",
      suspended: "Akun owner sedang ditangguhkan. Hubungi dukungan Lapabook.",
      rejected: "Pendaftaran akun owner ditolak.",
    };
    throw new OwnerStatusError(
      labelMap[owner.status] ?? `Akun owner belum aktif (status: ${owner.status}).`,
      owner.status,
    );
  }

  return { admin, ownerId: owner.id };
}

export async function getOwnerByAdminId(adminId: string) {
  const adapter = getDatabaseAdapter();
  return adapter.getVenueOwnerByAdminId(adminId);
}

// ─── Venue Staff Auth ───

export async function authenticateStaff(email: string, password: string) {
  const adapter = getDatabaseAdapter();
  if (!adapter.getStaffByEmail) return null;
  const staff = await adapter.getStaffByEmail(email);
  if (!staff || !staff.isActive) return null;
  if (!verifyPassword(password, staff.passwordHash)) return null;
  return staff;
}

export async function createVenueStaff(ownerId: string, data: { name: string; email: string; password: string; assignedVenueIds: string[] }) {
  const adapter = getDatabaseAdapter();
  if (!adapter.createStaff || !adapter.getStaffByEmail) throw new Error("Staff store tidak didukung adapter ini");
  const existing = await adapter.getStaffByEmail(data.email).catch(() => null);
  if (existing) throw new Error("Email staf sudah terdaftar");
  return adapter.createStaff({
    id: `vs-${Date.now()}`,
    ownerId,
    name: data.name,
    email: data.email,
    passwordHash: hashPassword(data.password),
    assignedVenueIds: data.assignedVenueIds,
    isActive: true,
  });
}
