import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, CUSTOMER_TOKEN_NAME } from "@/lib/auth/jwt";
import { getDatabaseAdapter } from "@/lib/adapters";

function toScheduledAt(bookingDate: string, startTime: string): string {
  return `${bookingDate}T${startTime.length === 5 ? `${startTime}:00` : startTime}`;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_TOKEN_NAME)?.value;
    const session = token ? await verifyToken(token) : null;
    if (!session || session.role !== "customer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id: code } = await params;
    const body = await request.json().catch(() => ({}));
    const adapter = getDatabaseAdapter();

    const booking = await adapter.getBookingByCode(code).catch(() => null);
    if (!booking) return NextResponse.json({ error: "Booking tidak ditemukan" }, { status: 404 });
    if (!booking.userId || booking.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (
      !["confirmed", "paid"].includes(booking.bookingStatus) ||
      !["paid", "dp_paid"].includes(booking.paymentStatus)
    ) {
      return NextResponse.json(
        { error: "Hanya booking yang sudah terkonfirmasi/dibayar yang dapat dibuka ke Mabar Publik." },
        { status: 400 },
      );
    }

    const maxPlayers = Math.max(2, Math.min(30, Number(body.maxPlayers ?? 10)));
    const rawPricePerPerson = Number(body.pricePerPerson);
    const pricePerPerson =
      Number.isFinite(rawPricePerPerson) && rawPricePerPerson > 0
        ? Math.round(rawPricePerPerson)
        : Math.ceil(booking.totalPrice / maxPlayers);
    const scheduledAt = toScheduledAt(booking.bookingDate, booking.startTime);

    const game = await adapter.createPickupGame({
      courtId: booking.courtId,
      hostCustomerId: session.userId,
      venueId: booking.venueId,
      title: String(body.title ?? `Mabar ${booking.bookingCode}`),
      sportType: booking.sportId,
      scheduledAt,
      durationMinutes: booking.durationMinutes,
      maxPlayers,
      pricePerPerson,
      totalPrice: booking.totalPrice,
      status: "open",
      description: body.description
        ? String(body.description)
        : `Konversi dari booking ${booking.bookingCode}`,
      skillLevel: body.skillLevel ? String(body.skillLevel) : "all",
      isRecurring: false,
    } as never);

    return NextResponse.json({ success: true, data: game }, { status: 201 });
  } catch (error) {
    console.error("Convert to mabar error:", error);
    return NextResponse.json({ error: "Gagal convert ke mabar" }, { status: 500 });
  }
}
