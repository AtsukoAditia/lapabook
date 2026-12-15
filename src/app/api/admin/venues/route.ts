import { NextResponse } from "next/server";
import { requireAdminMutation, requireAdminRole } from "@/lib/auth/guards";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };
const pool = globalForPg.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

export async function GET(request: Request) {
  try {
    const session = await requireAdminRole();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const url = new URL(request.url);
    const pageParam = url.searchParams.get("page");

    // tanpa ?page= → bentuk lama
    if (!pageParam) {
    const { rows: venues } = await pool.query(
      `SELECT v.*, vo.business_name, vo.pic_name
       FROM venues v
       LEFT JOIN venue_owners vo ON vo.id = v.owner_id
       WHERE ($1 = 'all' OR v.approval_status = $1)
       ORDER BY v.created_at DESC`,
      [url.searchParams.get("status") || "pending_review"]
    );
      return NextResponse.json({ venues });
    }

    const page = Math.max(1, parseInt(pageParam, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") ?? "25", 10) || 25));
    const offset = (page - 1) * limit;

    const [rowsRes, countRes] = await Promise.all([
      pool.query(
        `SELECT v.*, vo.business_name, vo.pic_name
         FROM venues v
         LEFT JOIN venue_owners vo ON vo.id = v.owner_id
         WHERE v.approval_status = 'pending_review'
         ORDER BY v.created_at DESC, v.id DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total FROM venues WHERE approval_status = 'pending_review'`
      ),
    ]);
    const total = countRes.rows[0]?.total ?? 0;

    return NextResponse.json({
      success: true,
      data: rowsRes.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin venues GET error:", error);
    return NextResponse.json({ error: "Gagal memuat data venue" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdminMutation();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json();
    const { name, address, areaId, phone, ownerId, openTime, closeTime, mapsUrl } = body;
    if (!name || !address) {
      return NextResponse.json({ error: "name dan address wajib diisi" }, { status: 400 });
    }

    const id = `venue-${Date.now()}`;
    const slug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const { rows } = await pool.query(
      `INSERT INTO venues (id, name, slug, address, area_id, phone, owner_id, open_time, close_time, maps_url, approval_status, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active', true)
       RETURNING *`,
      [
        id,
        String(name).trim(),
        slug,
        String(address).trim(),
        areaId || null,
        phone || null,
        ownerId || null,
        openTime || "08:00",
        closeTime || "22:00",
        mapsUrl || "",
      ]
    );

    return NextResponse.json({ success: true, venue: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Admin venues POST error:", error);
    return NextResponse.json({ error: "Gagal membuat venue" }, { status: 500 });
  }
}
