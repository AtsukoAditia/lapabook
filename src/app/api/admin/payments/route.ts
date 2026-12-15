import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth/guards";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };
const pool = globalForPg.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

export async function GET() {
  try {
    const session = await requireAdminRole();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { rows } = await pool.query(
      `SELECT * FROM bookings WHERE payment_status = 'waiting_confirmation' ORDER BY created_at DESC`
    );
    return NextResponse.json({ payments: rows });
  } catch (error) {
    console.error("Admin payments error:", error);
    return NextResponse.json({ error: "Gagal mengambil data pembayaran" }, { status: 500 });
  }
}
