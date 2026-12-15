import { NextRequest, NextResponse } from "next/server";
import { requireAdminRole, requireAdminMutation } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { ensurePromoTournamentTables, pool } from "@/lib/promo-tournament";

export async function GET() {
  try {
    const admin = await requireAdminRole();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensurePromoTournamentTables();
    const { rows } = await pool.query(
      `SELECT va.*, v.name as venue_name
       FROM venue_ads va
       LEFT JOIN venues v ON v.id = va.venue_id
       ORDER BY va.created_at DESC`
    );

    return NextResponse.json({ success: true, ads: rows });
  } catch (error) {
    console.error("Admin ads GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil data iklan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminMutation();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { venueId, targetAreaId, targetAreaName, headline, budget, startDate, endDate } = body;

    if (!venueId || !targetAreaName || !headline || !startDate || !endDate) {
      return NextResponse.json({ error: "Data iklan tidak lengkap" }, { status: 400 });
    }

    const adapter = getDatabaseAdapter();
    const venue = await adapter.getVenueById(venueId);
    if (!venue) {
      return NextResponse.json({ error: "Venue tidak ditemukan" }, { status: 404 });
    }

    await ensurePromoTournamentTables();
    const id = `ad-${crypto.randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query(
      `INSERT INTO venue_ads (id, venue_id, owner_id, target_area_id, target_area_name, headline, budget, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active')
       RETURNING *`,
      [
        id,
        venueId,
        venue.ownerId || admin.userId,
        targetAreaId || null,
        String(targetAreaName).trim(),
        String(headline).trim(),
        Math.max(50000, Number(budget) || 200000),
        startDate,
        endDate,
      ]
    );

    return NextResponse.json({ success: true, ad: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Admin ads POST error:", error);
    return NextResponse.json({ error: "Gagal membuat iklan" }, { status: 500 });
  }
}
