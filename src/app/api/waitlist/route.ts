import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, CUSTOMER_TOKEN_NAME } from "@/lib/auth/jwt";
import { getDatabaseAdapter } from "@/lib/adapters";

type WaitlistEntry = {
  courtId: string;
  date: string;
  startTime: string;
  endTime: string;
  customerId: string;
  createdAt: string;
};

const g = globalThis as unknown as { __lapabookWaitlist?: WaitlistEntry[] };
function store(): WaitlistEntry[] {
  if (!g.__lapabookWaitlist) g.__lapabookWaitlist = [];
  return g.__lapabookWaitlist;
}

function keyOf(e: Pick<WaitlistEntry, "courtId" | "date" | "startTime" | "customerId">): string {
  return `${e.courtId}|${e.date}|${e.startTime}|${e.customerId}`;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const courtId = searchParams.get("courtId") ?? "";
    const date = searchParams.get("date") ?? "";
    if (!courtId || !date) return NextResponse.json({ error: "courtId & date wajib" }, { status: 400 });
    const list = store().filter((w) => w.courtId === courtId && w.date === date);
    return NextResponse.json({ success: true, data: list });
  } catch {
    return NextResponse.json({ error: "Gagal ambil waitlist" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_TOKEN_NAME)?.value;
    const session = token ? await verifyToken(token) : null;
    if (!session || session.role !== "customer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json().catch(() => ({}));
    const { courtId, date, startTime, endTime } = body as Record<string, string>;
    if (!courtId || !date || !startTime || !endTime) {
      return NextResponse.json({ error: "Slot belum lengkap" }, { status: 400 });
    }
    const adapter = getDatabaseAdapter();
    // Auto-snatch: cek slot live via AvailabilityService — slot free → booking langsung.
    try {
      const { AvailabilityService } = await import("@/lib/services/availability-service");
      const svc = new AvailabilityService(adapter);
      const slots = await svc.getAvailableSlots({ courtId, date });
      const slot = slots.find((s) => s.startTime === startTime);
      if (slot?.isAvailable) {
        return NextResponse.json({ success: true, snatched: true });
      }
    } catch {
      // lanjut waitlist bila cek gagal
    }
    const entry: WaitlistEntry = {
      courtId,
      date,
      startTime,
      endTime,
      customerId: session.userId,
      createdAt: new Date().toISOString(),
    };
    const list = store();
    if (!list.some((w) => keyOf(w) === keyOf(entry))) list.push(entry);
    return NextResponse.json({ success: true, snatched: false, data: entry }, { status: 201 });
  } catch (error) {
    console.error("Waitlist POST error:", error);
    return NextResponse.json({ error: "Gagal join waitlist" }, { status: 500 });
  }
}
