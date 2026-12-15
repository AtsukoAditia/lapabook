import { NextRequest, NextResponse } from "next/server";
import { ensurePromoTournamentTables, getDemoTournaments, pool } from "@/lib/promo-tournament";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sport = searchParams.get("sport") || "";
    const area = searchParams.get("area") || "";
    const status = searchParams.get("status") || "";

    await ensurePromoTournamentTables();
    let sql = `SELECT * FROM tournaments WHERE 1=1`;
    const params: string[] = [];

    if (sport) {
      params.push(sport);
      sql += ` AND sport_slug = $${params.length}`;
    }
    if (area) {
      params.push(`%${area}%`);
      sql += ` AND area_name ILIKE $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND status = $${params.length}`;
    }
    sql += ` ORDER BY start_date ASC`;

    const { rows } = await pool.query(sql, params);
    if (rows.length === 0) {
      let demo = getDemoTournaments();
      if (sport) demo = demo.filter((t) => t.sport_slug === sport);
      if (area) demo = demo.filter((t) => t.area_name.toLowerCase().includes(area.toLowerCase()));
      return NextResponse.json({ success: true, tournaments: demo, isDemo: true });
    }

    return NextResponse.json({ success: true, tournaments: rows });
  } catch (error) {
    console.error("Tournaments GET error:", error);
    return NextResponse.json({ success: true, tournaments: getDemoTournaments(), isDemo: true });
  }
}
