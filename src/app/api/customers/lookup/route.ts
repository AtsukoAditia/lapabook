import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, CUSTOMER_TOKEN_NAME } from "@/lib/auth/jwt";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };
const pool = globalForPg.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

// GET /api/customers/lookup?q= — cari pelanggan by HP/email/nama (maks 10 hasil).
// Dipakai saat tambah member Team Wallet (Sprint 2.3).
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_TOKEN_NAME)?.value;
    const session = token ? await verifyToken(token) : null;
    if (!session || session.role !== "customer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim();
    if (q.length < 2) return NextResponse.json({ success: true, data: [] });

    const like = `%${q}%`;
    const { rows } = await pool.query(
      `SELECT id, name, email, phone FROM customers
       WHERE is_active = true AND (name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1)
       ORDER BY name ASC LIMIT 10`,
      [like]);
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error("Customers lookup error:", error);
    return NextResponse.json({ error: "Gagal mencari pelanggan" }, { status: 500 });
  }
}
