import { NextRequest, NextResponse } from "next/server";
import { requireOwnerOnly } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { ensurePromoTournamentTables, pool } from "@/lib/promo-tournament";

export async function GET() {
  try {
    const owner = await requireOwnerOnly();
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensurePromoTournamentTables();
    const { rows } = await pool.query(
      `SELECT va.*, v.name as venue_name
       FROM venue_ads va
       LEFT JOIN venues v ON v.id = va.venue_id
       WHERE va.owner_id = $1
       ORDER BY va.created_at DESC`,
      [owner.ownerId]
    );

    return NextResponse.json({ success: true, ads: rows });
  } catch (error) {
    console.error("Owner ads GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil data iklan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await requireOwnerOnly();
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { venueId, targetAreaId, targetAreaName, headline, budget, startDate, endDate } = body;

    if (!venueId || !targetAreaName || !headline || !startDate || !endDate) {
      return NextResponse.json({ error: "Data iklan tidak lengkap" }, { status: 400 });
    }

    const adapter = getDatabaseAdapter();
    const venue = await adapter.getVenueById(venueId);
    if (!venue || venue.ownerId !== owner.ownerId) {
      return NextResponse.json({ error: "Venue tidak ditemukan atau bukan milik Anda" }, { status: 403 });
    }

    await ensurePromoTournamentTables();
    const id = `ad-${crypto.randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query(
      `INSERT INTO venue_ads (id, venue_id, owner_id, target_area_id, target_area_name, headline, budget, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
       RETURNING *`,
      [
        id,
        venueId,
        owner.ownerId,
        targetAreaId || null,
        String(targetAreaName).trim(),
        String(headline).trim(),
        Math.max(50000, Number(budget) || 150000),
        startDate,
        endDate,
      ]
    );

    return NextResponse.json({ success: true, ad: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Owner ads POST error:", error);
    return NextResponse.json({ error: "Gagal mengajukan iklan" }, { status: 500 });
  }
}
