import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, CUSTOMER_TOKEN_NAME } from "@/lib/auth/jwt";
import { ensurePromoTournamentTables, pool } from "@/lib/promo-tournament";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (id.startsWith("demo-")) {
    return NextResponse.json(
      { error: "Ini adalah turnamen contoh demo. Buat turnamen aktif dari dashboard Owner/Admin untuk pendaftaran nyata." },
      { status: 400 }
    );
  }

  let body: { teamName?: string; captainName?: string; captainPhone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  const { teamName, captainName, captainPhone } = body;
  if (!teamName || !captainName || !captainPhone) {
    return NextResponse.json({ error: "Nama tim, nama kapten, dan No. WhatsApp wajib diisi" }, { status: 400 });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_TOKEN_NAME)?.value;
  const session = token ? await verifyToken(token) : null;

  await ensurePromoTournamentTables();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tRes = await client.query(
      `SELECT id, status, current_teams, max_teams FROM tournaments WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (tRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Turnamen tidak ditemukan" }, { status: 404 });
    }

    const t = tRes.rows[0];
    if (t.status !== "open") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Pendaftaran turnamen sudah ditutup" }, { status: 400 });
    }
    if (t.current_teams >= t.max_teams) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Kuota tim sudah penuh" }, { status: 400 });
    }

    const regId = `reg-${crypto.randomUUID().slice(0, 8)}`;
    const { rows } = await client.query(
      `INSERT INTO tournament_registrations (id, tournament_id, customer_id, team_name, captain_name, captain_phone)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [regId, id, session?.userId || null, teamName.trim(), captainName.trim(), captainPhone.trim()]
    );

    await client.query(
      `UPDATE tournaments SET current_teams = current_teams + 1 WHERE id = $1`,
      [id]
    );

    await client.query("COMMIT");
    return NextResponse.json({ success: true, registration: rows[0] }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Tournament register POST error:", error);
    return NextResponse.json({ error: "Gagal mendaftar turnamen" }, { status: 500 });
  } finally {
    client.release();
  }
}
