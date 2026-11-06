import { NextRequest, NextResponse } from "next/server";
import { requireOwnerScope } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { z } from "zod";

const walkInSchema = z.object({
  courtId: z.string().min(1),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  customerName: z.string().min(1).max(100),
  paymentType: z.enum(["cash_full", "cash_dp"]),
});

/**
 * POST /api/owner/walk-in — 1-Tap Walk-In Block (kasir, <=3 detik).
 * Owner + venue_staff (scope assignedVenueIds).
 */
export async function POST(request: NextRequest) {
  const session = await requireOwnerScope();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const parsed = walkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Input tidak valid" }, { status: 400 });
  }
  const d = parsed.data;
  const adapter = getDatabaseAdapter();

  // Scope venue: owner bebas, staff hanya assignedVenueIds
  const venues = await adapter.getVenuesByOwner(session.ownerId);
  const ownIds = new Set(venues.map((v) => v.id));
  const court = await adapter.getCourtById(d.courtId);
  if (!court || !ownIds.has(court.venueId)) {
    return NextResponse.json({ error: "Lapangan bukan milik Anda" }, { status: 403 });
  }
  if (session.role === "venue_staff" && !session.venueIds.includes(court.venueId)) {
    return NextResponse.json({ error: "Di luar venue tugas Anda" }, { status: 403 });
  }

  // Cek tabrakan slot
  const existing = await adapter.getBookingsByVenueIds([court.venueId]);
  const clash = existing.some(
    (b) => b.courtId === d.courtId && b.bookingDate === d.bookingDate &&
      b.bookingStatus !== "cancelled" && d.startTime < b.endTime && b.startTime < d.endTime,
  );
  if (clash) return NextResponse.json({ error: "Slot sudah terisi" }, { status: 409 });

  const bookingCode = `WI-${Date.now().toString(36).toUpperCase()}`;
  const paymentStatus = d.paymentType === "cash_full" ? "paid" : "dp_paid";
  // Harga dari pricing rule venue bila ada (fallback 0)
  let totalPrice = 0;
  try {
    const rules = await adapter.getPricingRules(d.courtId).catch(() => []);
    const rule = (rules ?? [])[0];
    if (rule) totalPrice = Number((rule as unknown as Record<string, unknown>).pricePerHour ?? (rule as unknown as Record<string, unknown>).price ?? 0);
  } catch { /* fallback 0 */ }
  if (d.paymentType === "cash_dp") totalPrice = Math.round(totalPrice / 2);
  const booking = await adapter.createBooking({
    customerName: d.customerName,
    customerPhone: `walk-in:${session.userId}`,
    customerEmail: "walk-in@kasir.local",
    venueId: court.venueId,
    courtId: d.courtId,
    sportId: court.sportId ?? "",
    bookingDate: d.bookingDate,
    startTime: d.startTime,
    endTime: d.endTime,
    durationMinutes: 60,
    totalPrice,
    notes: `walk-in ${bookingCode} ${paymentStatus} oleh ${session.name}`,
    downPaymentType: d.paymentType === "cash_dp" ? "dp50" : "full",
  });
  return NextResponse.json({ ok: true, bookingCode, id: booking.id }, { status: 201 });
}
