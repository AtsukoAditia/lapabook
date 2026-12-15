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
    if (!["active", "paused", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
    }

    await ensurePromoTournamentTables();
    const { rows } = await pool.query(
      `UPDATE venue_ads SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Iklan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, ad: rows[0] });
  } catch (error) {
    console.error("Admin ad PATCH error:", error);
    return NextResponse.json({ error: "Gagal mengubah status iklan" }, { status: 500 });
  }
}
