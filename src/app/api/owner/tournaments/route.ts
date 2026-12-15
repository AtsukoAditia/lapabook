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
      `SELECT * FROM tournaments WHERE owner_id = $1 ORDER BY created_at DESC`,
      [owner.ownerId]
    );

    return NextResponse.json({ success: true, tournaments: rows });
  } catch (error) {
    console.error("Owner tournaments GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil data turnamen" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const owner = await requireOwnerOnly();
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      venueId,
      title,
      sportSlug,
      areaName,
      startDate,
      endDate,
      registrationFee,
      prizePool,
      maxTeams,
      description,
    } = body;

    if (!venueId || !title || !sportSlug || !areaName || !startDate || !endDate) {
      return NextResponse.json({ error: "Data turnamen tidak lengkap" }, { status: 400 });
    }

    const adapter = getDatabaseAdapter();
    const venue = await adapter.getVenueById(venueId);
    if (!venue || venue.ownerId !== owner.ownerId) {
      return NextResponse.json({ error: "Venue tidak ditemukan atau bukan milik Anda" }, { status: 403 });
    }

    await ensurePromoTournamentTables();
    const id = `trn-${crypto.randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query(
      `INSERT INTO tournaments (
         id, venue_id, owner_id, created_by_role, title, sport_slug, area_name, venue_name,
         start_date, end_date, registration_fee, prize_pool, max_teams, description, status
       )
       VALUES ($1, $2, $3, 'owner', $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'open')
       RETURNING *`,
      [
        id,
        venueId,
        owner.ownerId,
        String(title).trim(),
        sportSlug,
        String(areaName).trim(),
        venue.name,
        startDate,
        endDate,
        Math.max(0, Number(registrationFee) || 0),
        Math.max(0, Number(prizePool) || 0),
        Math.max(4, Number(maxTeams) || 16),
        description ? String(description).trim() : "",
      ]
    );

    return NextResponse.json({ success: true, tournament: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Owner tournaments POST error:", error);
    return NextResponse.json({ error: "Gagal membuat turnamen" }, { status: 500 });
  }
}
