import { NextResponse } from "next/server";
import { requireAdminMutation, requireOwnerOnly } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };
const pool = globalForPg.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

async function authorizeCamera(venueId: string): Promise<"ok" | "unauthorized" | "forbidden"> {
  const admin = await requireAdminMutation();
  if (admin) return "ok";
  const owner = await requireOwnerOnly();
  if (!owner) return "unauthorized";
  const venues = await getDatabaseAdapter().getVenuesByOwner(owner.ownerId);
  return venues.some((v) => v.id === venueId) ? "ok" : "forbidden";
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string; cameraId: string }> }) {
  try {
    const { id: venueId, cameraId } = await params;
    const auth = await authorizeCamera(venueId);
    if (auth === "unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (auth === "forbidden") return NextResponse.json({ error: "Venue bukan milik Anda" }, { status: 403 });

    const { name, cameraType, snapshotUrl, crowdLevel, isPublic, status } = await request.json();

    const fields: string[] = [];
    const p: unknown[] = [];

    if (name !== undefined) { p.push(name); fields.push(`name = $${p.length}`); }
    if (cameraType !== undefined) { p.push(cameraType); fields.push(`camera_type = $${p.length}`); }
    if (snapshotUrl !== undefined) { p.push(snapshotUrl); fields.push(`snapshot_url = $${p.length}`); }
    if (crowdLevel !== undefined) { p.push(crowdLevel); fields.push(`crowd_level = $${p.length}`); }
    if (isPublic !== undefined) { p.push(isPublic); fields.push(`is_public = $${p.length}`); }
    if (status !== undefined) { p.push(status); fields.push(`status = $${p.length}`); }

    if (fields.length === 0) {
      return NextResponse.json({ error: "Tidak ada data yang diupdate" }, { status: 400 });
    }

    p.push(cameraId, venueId);
    const { rows } = await pool.query(
      `UPDATE venue_cameras SET ${fields.join(",")}, last_updated = NOW() WHERE id = $${p.length - 1} AND venue_id = $${p.length} RETURNING *`,
      p,
    );

    return NextResponse.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error("Camera PUT error:", error);
    return NextResponse.json({ error: "Gagal update kamera" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string; cameraId: string }> }) {
  try {
    const { id: venueId, cameraId } = await params;
    const auth = await authorizeCamera(venueId);
    if (auth === "unauthorized") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (auth === "forbidden") return NextResponse.json({ error: "Venue bukan milik Anda" }, { status: 403 });

    await pool.query("DELETE FROM venue_cameras WHERE id = $1 AND venue_id = $2", [cameraId, venueId]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Camera DELETE error:", error);
    return NextResponse.json({ error: "Gagal menghapus kamera" }, { status: 500 });
  }
}
