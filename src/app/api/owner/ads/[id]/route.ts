import { NextRequest, NextResponse } from "next/server";
import { requireOwnerOnly } from "@/lib/auth/guards";
import { ensurePromoTournamentTables, pool } from "@/lib/promo-tournament";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const owner = await requireOwnerOnly();
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { action } = await request.json();
    if (!["pause", "resume"].includes(action)) {
      return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
    }

    await ensurePromoTournamentTables();
    const nextStatus = action === "pause" ? "paused" : "active";
    const allowedFrom = action === "pause" ? "active" : "paused";

    const { rows } = await pool.query(
      `UPDATE venue_ads SET status = $1
       WHERE id = $2 AND owner_id = $3 AND status = $4
       RETURNING *`,
      [nextStatus, id, owner.ownerId, allowedFrom]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Iklan tidak ditemukan atau status tidak sesuai" }, { status: 404 });
    }

    return NextResponse.json({ success: true, ad: rows[0] });
  } catch (error) {
    console.error("Owner ad PATCH error:", error);
    return NextResponse.json({ error: "Gagal memperbarui iklan" }, { status: 500 });
  }
}
