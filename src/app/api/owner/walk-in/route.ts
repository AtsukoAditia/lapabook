import { NextRequest, NextResponse } from "next/server";
import { requireOwnerScope } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";
import { hasBlockedSlotConflict, hasBookingConflict } from "@/lib/services/availability-service";
import { calculateDynamicPrice } from "@/lib/services/pricing-service";
import { z } from "zod";

const walkInSchema = z.object({
  courtId: z.string().min(1),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  customerName: z.string().min(1).max(100),
  paymentType: z.enum(["cash_full", "cash_dp"]),
});

function toMins(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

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
  const durationMinutes = toMins(d.endTime) - toMins(d.startTime);
  if (durationMinutes <= 0 || durationMinutes % 30 !== 0) {
    return NextResponse.json({ error: "Rentang jam tidak valid" }, { status: 400 });
  }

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

  // Bersihkan booking waiting_payment kedaluwarsa & cek tabrakan aktif + blocked slots
  await adapter.expireBookings().catch(() => {});
  const [existingBookings, blockedSlots, pricingRules] = await Promise.all([
    adapter.getBookingsByCourtAndDate(d.courtId, d.bookingDate),
    adapter.getBlockedSlots(d.courtId, d.bookingDate),
    adapter.getPricingRules(d.courtId).catch(() => []),
  ]);
  if (
    hasBookingConflict(existingBookings, d.startTime, d.endTime) ||
    hasBlockedSlotConflict(blockedSlots, d.startTime, d.endTime)
  ) {
    return NextResponse.json({ error: "Slot sudah terisi atau diblokir" }, { status: 409 });
  }

  // Hitung tarif penuh sesuai dynamic pricing rule & basePrice lapangan
  let totalPrice = Math.round((court.basePrice ?? 0) * (durationMinutes / 60));
  try {
    totalPrice = await calculateDynamicPrice(
      {
        durationMinutes,
        basePrice: court.basePrice ?? 0,
        pricingRules,
        bookingDate: d.bookingDate,
        startTime: d.startTime,
        courtId: d.courtId,
        adapter,
      },
      adapter,
    );
  } catch { /* fallback to basePrice calculation */ }

  const paidType = d.paymentType === "cash_dp" ? "dp50" : "full";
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
    durationMinutes,
    totalPrice,
    notes: `walk-in ${d.paymentType} oleh ${session.name}`,
    downPaymentType: paidType,
  });

  // Langsung konfirmasi pembayaran tunai agar slot tidak kadaluarsa setelah 15 menit
  const paidAmount = d.paymentType === "cash_dp" ? Math.ceil(totalPrice / 2) : totalPrice;
  const confirmed = totalPrice > 0
    ? await adapter.confirmPayment(booking.id, session.userId, paidAmount)
    : await adapter.updateBookingStatus(booking.id, "confirmed", d.paymentType === "cash_dp" ? "dp_paid" : "paid");

  await adapter.createAuditLog({
    action: "booking_confirmed",
    targetType: "booking",
    targetId: booking.id,
    actorType: "admin",
    actorId: session.userId,
    details: `Walk-in ${booking.bookingCode} (${d.paymentType}) oleh ${session.name}`,
    previousValue: "waiting_payment",
    newValue: confirmed.paymentStatus,
  }).catch(() => {});

  return NextResponse.json(
    {
      ok: true,
      bookingCode: confirmed.bookingCode,
      id: confirmed.id,
      bookingStatus: confirmed.bookingStatus,
      paymentStatus: confirmed.paymentStatus,
      totalPrice: confirmed.totalPrice,
      paidAmount: confirmed.paidAmount ?? paidAmount,
    },
    { status: 201 },
  );
}
