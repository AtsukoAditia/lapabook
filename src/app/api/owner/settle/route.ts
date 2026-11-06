import { NextRequest, NextResponse } from "next/server";
import { requireOwnerScope } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { z } from "zod";

const settleSchema = z.object({ bookingId: z.string().min(1) });

/**
 * POST /api/owner/settle — 1-Tap Settlement: dp_paid -> paid (pelunasan tunai di kasir).
 * Owner + venue_staff (scope assignedVenueIds).
 */
export async function POST(request: NextRequest) {
  const session = await requireOwnerScope();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const parsed = settleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bookingId wajib" }, { status: 400 });

  const adapter = getDatabaseAdapter();
  const booking = await adapter.getBookingById(parsed.data.bookingId);
  if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan" }, { status: 404 });

  const venues = await adapter.getVenuesByOwner(session.ownerId);
  const ownIds = new Set(venues.map((v) => v.id));
  if (!ownIds.has(booking.venueId)) return NextResponse.json({ error: "Bukan milik Anda" }, { status: 403 });
  if (session.role === "venue_staff" && !session.venueIds.includes(booking.venueId)) {
    return NextResponse.json({ error: "Di luar venue tugas Anda" }, { status: 403 });
  }
  if (booking.paymentStatus !== "dp_paid") {
    return NextResponse.json({ error: `Status ${booking.paymentStatus} tidak bisa disettle` }, { status: 409 });
  }

  const updated = await adapter.updateBookingStatus(booking.id, "confirmed", "paid");
  return NextResponse.json({ ok: true, booking: { id: updated.id, paymentStatus: updated.paymentStatus } });
}
