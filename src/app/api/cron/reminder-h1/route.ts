import { NextRequest, NextResponse } from "next/server";
import { getDatabaseAdapter } from "@/lib/adapters";
import { sendNotification } from "@/lib/services/notification-service";

function tomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const auth = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const adapter = getDatabaseAdapter();
  const date = request.nextUrl.searchParams.get("date") || tomorrowDate();
  const bookings = await adapter.getBookingsByDate(date);
  let sent = 0;
  const failed: string[] = [];
  for (const b of bookings) {
    const recipient = b.customerEmail || b.customerPhone;
    if (!recipient) {
      failed.push(b.bookingCode);
      continue;
    }
    try {
      await sendNotification({
        type: "reminder_before_booking",
        channel: b.customerEmail ? "email" : "whatsapp",
        booking: b,
        recipient,
      });
      sent += 1;
    } catch {
      failed.push(b.bookingCode);
    }
  }
  return NextResponse.json({ success: true, date, total: bookings.length, sent, failed });
}
