import { NextRequest, NextResponse } from "next/server";
import { requireAdminRole, requireAdminMutation } from "@/lib/auth/guards";
import { ensurePromoTournamentTables, pool } from "@/lib/promo-tournament";

export async function GET() {
  try {
    const admin = await requireAdminRole();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensurePromoTournamentTables();
    const { rows } = await pool.query(`SELECT * FROM tournaments ORDER BY created_at DESC`);
    return NextResponse.json({ success: true, tournaments: rows });
  } catch (error) {
    console.error("Admin tournaments GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil data turnamen" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminMutation();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      venueId,
      venueName,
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

    if (!title || !sportSlug || !areaName || !venueName || !startDate || !endDate) {
      return NextResponse.json({ error: "Data turnamen tidak lengkap" }, { status: 400 });
    }

    await ensurePromoTournamentTables();
    const id = `trn-${crypto.randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query(
      `INSERT INTO tournaments (
         id, venue_id, owner_id, created_by_role, title, sport_slug, area_name, venue_name,
         start_date, end_date, registration_fee, prize_pool, max_teams, description, status
       )
       VALUES ($1, $2, NULL, 'admin', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'open')
       RETURNING *`,
      [
        id,
        venueId || null,
        String(title).trim(),
        sportSlug,
        String(areaName).trim(),
        String(venueName).trim(),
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
    console.error("Admin tournaments POST error:", error);
    return NextResponse.json({ error: "Gagal membuat turnamen" }, { status: 500 });
  }
}
