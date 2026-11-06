import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, ADMIN_TOKEN_NAME } from "@/lib/auth/jwt";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_TOKEN_NAME)?.value;
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const session = await verifyToken(token);
    if (!session || !["admin", "super_admin"].includes(session.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const adapter = getDatabaseAdapter();
    const url = new URL(request.url);
    // Tanpa ?page= → bentuk lama dipakai /admin dashboard page (LIMIT 500 anti full-scan)
    if (!url.searchParams.get("page")) {
      const { data } = await adapter.getBookingsPaged({}, 500, 0);
      return NextResponse.json({ bookings: data });
    }

    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") ?? "25", 10) || 25));
    const offset = (page - 1) * limit;
    const filter: { status?: string; search?: string } = {};
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("search");
    if (status && status !== "all") filter.status = status;
    if (search) filter.search = search;
    const { data, total } = await adapter.getBookingsPaged(filter, limit, offset);
    return NextResponse.json({
      success: true,
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return NextResponse.json({ error: "Gagal mengambil data booking" }, { status: 500 });
  }
}
