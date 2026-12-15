import { NextRequest, NextResponse } from "next/server";
import { PaymentService } from "@/lib/services/payment-service";
import { requireAdminMutation } from "@/lib/auth/guards";
import { logAudit } from "@/lib/audit";

const paymentService = new PaymentService();

type RouteContext = { params: Promise<{ id: string }> };

async function handlePaymentAction(request: NextRequest, { params }: RouteContext) {
  try {
    const adminSession = await requireAdminMutation();
    if (!adminSession) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { action } = body as { action?: string };

    if (!action || !["confirm", "reject", "refund-approve", "refund-reject"].includes(action)) {
      return NextResponse.json(
        { error: 'action harus "confirm", "reject", "refund-approve", atau "refund-reject"' },
        { status: 400 },
      );
    }

    const actor = adminSession.userId;
    const booking =
      action === "confirm"
        ? await paymentService.confirmPayment(id, actor)
        : action === "reject"
          ? await paymentService.rejectPayment(id, actor)
          : action === "refund-approve"
            ? await paymentService.approveRefund(id, actor)
            : await paymentService.rejectRefund(id, actor);

    // Audit trail: konfirmasi/penolakan pembayaran manual
    await logAudit(
      adminSession.userId,
      adminSession.role,
      `payment.${action}`,
      "booking",
      id,
      { bookingCode: booking.bookingCode },
    ).catch(() => {});

    return NextResponse.json({ success: true, booking });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses pembayaran";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handlePaymentAction(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handlePaymentAction(request, context);
}
