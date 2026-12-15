import { NextResponse } from "next/server";
import { ensurePromoTournamentTables, getDemoTournaments, pool } from "@/lib/promo-tournament";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const demo = getDemoTournaments().find((t) => t.id === id);
    if (demo) {
      return NextResponse.json({
        success: true,
        tournament: demo,
        registrations: [
          { id: "demo-reg-1", team_name: "Garuda FC", captain_name: "Budi", status: "registered" },
          { id: "demo-reg-2", team_name: "Rajawali United", captain_name: "Andi", status: "registered" },
        ],
      });
    }

    await ensurePromoTournamentTables();
    const { rows } = await pool.query(`SELECT * FROM tournaments WHERE id = $1`, [id]);
    if (rows.length === 0) {
      return NextResponse.json({ error: "Turnamen tidak ditemukan" }, { status: 404 });
    }

    const regs = await pool.query(
      `SELECT id, team_name, captain_name, status, created_at
       FROM tournament_registrations
       WHERE tournament_id = $1
       ORDER BY created_at ASC`,
      [id]
    );

    return NextResponse.json({
      success: true,
      tournament: rows[0],
      registrations: regs.rows,
    });
  } catch (error) {
    console.error("Tournament detail GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil detail turnamen" }, { status: 500 });
  }
}
