import { NextResponse, type NextRequest } from "next/server";
import { getDatabaseAdapter } from "@/lib/adapters";
import { requireAdminMutation } from "@/lib/auth/guards";
import { LoyaltyService } from "@/lib/services/loyalty-service";
import { logAudit } from "@/lib/audit";
import type { Booking } from "@/lib/types/domain";

const VALID_STATUSES: Booking["bookingStatus"][] = [
  "pending",
  "waiting_payment",
  "paid",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
  "no_show",
];

// Statuses that trigger loyalty point earning
const POINTS_EARNING_STATUSES: Booking["bookingStatus"][] = ["confirmed", "completed", "paid"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const adminSession = await requireAdminMutation();
    if (!adminSession) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, paymentStatus } = body as { status?: string; paymentStatus?: string };

    if (!status || !VALID_STATUSES.includes(status as Booking["bookingStatus"])) {
      return NextResponse.json(
        { error: `Status tidak valid. Gunakan: ${VALID_STATUSES.join(", ")}` },
        { status: 400 },
      );
    }

    const adapter = getDatabaseAdapter();
    const booking = await adapter.updateBookingStatus(
      id,
      status as Booking["bookingStatus"],
      paymentStatus as Booking["paymentStatus"] | undefined,
    );

    // Audit trail: siapa mengubah status booking
    await logAudit(
      adminSession.userId,
      adminSession.role,
      "booking.status_update",
      "booking",
      id,
      { status, paymentStatus, bookingCode: booking.bookingCode },
    ).catch(() => {});

    // Add loyalty points idempotently when booking is confirmed/completed and paid
    if (
      POINTS_EARNING_STATUSES.includes(status as Booking["bookingStatus"]) &&
      booking.paymentStatus === "paid"
    ) {
      try {
        let customerId = booking.userId;
        if (!customerId && booking.customerEmail) {
          const customer = await adapter.getCustomerByEmail(booking.customerEmail);
          customerId = customer?.id;
        }
        if (customerId) {
          const loyalty = new LoyaltyService(adapter);
          await loyalty.awardBookingPoints(customerId, booking.id, booking.totalPrice, booking.bookingCode);
        }
      } catch (pointsError) {
        console.warn("Failed to add loyalty points:", pointsError);
      }
    }

    return NextResponse.json({ booking });
  } catch (error) {
    console.error("Error updating booking status:", error);
    const message =
      error instanceof Error ? error.message : "Gagal update status booking";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
