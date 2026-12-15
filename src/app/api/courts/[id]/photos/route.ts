import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { requireAdminMutation, requireOwnerOnly } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };
const pool = globalForPg.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

async function authorizeCourtMutation(courtId: string): Promise<"ok" | "unauthorized" | "forbidden"> {
  const admin = await requireAdminMutation();
  if (admin) return "ok";
  const owner = await requireOwnerOnly();
  if (!owner) return "unauthorized";
  const adapter = getDatabaseAdapter();
  const [venues, court] = await Promise.all([
    adapter.getVenuesByOwner(owner.ownerId),
    adapter.getCourtById(courtId),
  ]);
  if (!court || !venues.some((v) => v.id === court.venueId)) return "forbidden";
  return "ok";
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: courtId } = await params;
    const { rows } = await pool.query(
      "SELECT * FROM court_photos WHERE court_id = $1 ORDER BY sort_order ASC, created_at DESC",
      [courtId],
    );
    return NextResponse.json({ photos: rows });
  } catch (error) {
    console.error("[Photos GET] Error:", error);
    return NextResponse.json({ error: "Gagal mengambil foto" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: courtId } = await params;
    const auth = await authorizeCourtMutation(courtId);
    if (auth === "unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (auth === "forbidden") return NextResponse.json({ error: "Lapangan bukan milik Anda" }, { status: 403 });

    const { url, caption, sortOrder } = await request.json();

    if (!url) {
      return NextResponse.json({ error: "URL foto wajib diisi" }, { status: 400 });
    }

    const photoId = `photo-${Date.now()}`;
    await pool.query(
      "INSERT INTO court_photos (id, court_id, url, caption, sort_order) VALUES ($1, $2, $3, $4, $5)",
      [photoId, courtId, url, caption || "", sortOrder || 0],
    );

    return NextResponse.json({ id: photoId, courtId, url, caption: caption || "", sortOrder: sortOrder || 0 }, { status: 201 });
  } catch (error) {
    console.error("[Photos POST] Error:", error);
    return NextResponse.json({ error: "Gagal menambah foto" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: courtId } = await params;
    const auth = await authorizeCourtMutation(courtId);
    if (auth === "unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (auth === "forbidden") return NextResponse.json({ error: "Lapangan bukan milik Anda" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const photoId = searchParams.get("photoId");

    if (!photoId) {
      return NextResponse.json({ error: "photoId wajib diisi" }, { status: 400 });
    }

    await pool.query(
      "DELETE FROM court_photos WHERE id = $1 AND court_id = $2",
      [photoId, courtId],
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Photos DELETE] Error:", error);
    return NextResponse.json({ error: "Gagal menghapus foto" }, { status: 500 });
  }
}
