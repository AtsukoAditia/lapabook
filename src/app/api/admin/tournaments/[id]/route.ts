import { NextRequest, NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/auth/guards";
import { ensurePromoTournamentTables, pool } from "@/lib/promo-tournament";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminMutation();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status } = await request.json();
    if (!["open", "ongoing", "completed", "cancelled"].includes(status)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
    }

    await ensurePromoTournamentTables();
    const { rows } = await pool.query(
      `UPDATE tournaments SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Turnamen tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, tournament: rows[0] });
  } catch (error) {
    console.error("Admin tournament PATCH error:", error);
    return NextResponse.json({ error: "Gagal mengubah status turnamen" }, { status: 500 });
  }
}
