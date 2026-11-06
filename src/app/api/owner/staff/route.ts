import { NextRequest, NextResponse } from "next/server";
import { requireOwnerOnly } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { createVenueStaff } from "@/lib/auth/service";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(150),
  password: z.string().min(6).max(100),
  assignedVenueIds: z.array(z.string()).min(1).max(50),
});

export async function GET() {
  const session = await requireOwnerOnly();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const adapter = getDatabaseAdapter();
  if (!adapter.getStaffByOwner) return NextResponse.json({ staff: [] });
  const list = await adapter.getStaffByOwner(session.ownerId);
  // venues milik owner untuk validasi scope
  const venues = await adapter.getVenuesByOwner(session.ownerId);
  return NextResponse.json({
    staff: list.map((s) => ({ id: s.id, name: s.name, email: s.email, assignedVenueIds: s.assignedVenueIds, isActive: s.isActive, createdAt: s.createdAt })),
    venues: venues.map((v) => ({ id: v.id, name: v.name })),
  });
}

export async function POST(request: NextRequest) {
  const session = await requireOwnerOnly();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Input tidak valid" }, { status: 400 });
  }
  // Pastikan venue yang di-assign milik owner ini
  const adapter = getDatabaseAdapter();
  const venues = await adapter.getVenuesByOwner(session.ownerId);
  const ownIds = new Set(venues.map((v) => v.id));
  const invalid = parsed.data.assignedVenueIds.filter((id) => !ownIds.has(id));
  if (invalid.length > 0) return NextResponse.json({ error: "Venue bukan milik Anda" }, { status: 403 });
  try {
    const staff = await createVenueStaff(session.ownerId, parsed.data);
    return NextResponse.json({ ok: true, staff: { id: staff.id, name: staff.name, email: staff.email, assignedVenueIds: staff.assignedVenueIds } }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal membuat staf" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await requireOwnerOnly();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id wajib" }, { status: 400 });
  const adapter = getDatabaseAdapter();
  if (!adapter.deleteStaff || !adapter.getStaffByOwner) return NextResponse.json({ error: "Tidak didukung" }, { status: 501 });
  const list = await adapter.getStaffByOwner(session.ownerId);
  if (!list.some((s) => s.id === id)) return NextResponse.json({ error: "Staf tidak ditemukan" }, { status: 404 });
  await adapter.deleteStaff(id);
  return NextResponse.json({ ok: true });
}
