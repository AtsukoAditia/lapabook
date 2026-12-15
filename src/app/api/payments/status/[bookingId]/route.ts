import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, ADMIN_TOKEN_NAME, CUSTOMER_TOKEN_NAME } from "@/lib/auth/jwt";
import { getDatabaseAdapter } from "@/lib/adapters";

const ADMIN_ROLES = new Set(["admin", "super_admin", "ops_admin", "superadmin", "staff"]);

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> },
) {
  try {
    const cookieStore = await cookies();
    const customerToken = cookieStore.get(CUSTOMER_TOKEN_NAME)?.value;
    const adminToken = cookieStore.get(ADMIN_TOKEN_NAME)?.value;

    const customerSession = customerToken ? await verifyToken(customerToken) : null;
    const adminSession = adminToken ? await verifyToken(adminToken) : null;

    const isAdmin = Boolean(adminSession && ADMIN_ROLES.has(adminSession.role));
    const isCustomer = customerSession?.role === "customer";

    if (!isAdmin && !isCustomer) {
      return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
    }

    const { bookingId } = await params;
    const adapter = getDatabaseAdapter();
    const booking = await adapter.getBookingById(bookingId);

    if (!booking) {
      return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
    }

    if (!isAdmin) {
      if (!booking.userId || booking.userId !== customerSession!.userId) {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
    }

    const paid = booking.paidAmount ?? 0;
    return NextResponse.json({
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod ?? "manual",
      midtransOrderId: booking.midtransOrderId ?? null,
      totalPrice: booking.totalPrice,
      downPaymentAmount: booking.downPaymentAmount ?? 0,
      paidAmount: paid,
      remaining: Math.max(0, booking.totalPrice - paid),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengecek status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
