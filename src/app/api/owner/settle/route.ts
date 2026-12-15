import { NextRequest, NextResponse } from "next/server";
import { requireOwnerScope } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { LoyaltyService } from "@/lib/services/loyalty-service";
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

  const remaining = Math.max(0, booking.totalPrice - (booking.paidAmount ?? 0));
  const updated = remaining > 0
    ? await adapter.confirmPayment(booking.id, session.userId, remaining)
    : await adapter.updateBookingStatus(booking.id, "confirmed", "paid");

  await adapter.createAuditLog({
    action: "payment_confirmed",
    targetType: "booking",
    targetId: booking.id,
    actorType: "admin",
    actorId: session.userId,
    details: `Settlement tunai ${booking.bookingCode} oleh ${session.name}`,
    previousValue: "dp_paid",
    newValue: "paid",
  }).catch(() => {});

  if (booking.userId && updated.paymentStatus === "paid") {
    const loyalty = new LoyaltyService(adapter);
    await loyalty.awardBookingPoints(booking.userId, booking.id, booking.totalPrice, booking.bookingCode).catch(() => {});
  }

  return NextResponse.json({ ok: true, booking: { id: updated.id, paymentStatus: updated.paymentStatus, paidAmount: updated.paidAmount } });
}
