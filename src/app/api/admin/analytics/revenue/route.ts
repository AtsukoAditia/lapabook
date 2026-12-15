import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function GET() {
  try {
    const session = await requireAdminRole();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // SQL aggregate di adapter — anti full-scan (Sprint 1.3)
    // ponytail: mock/sheets fallback ringkas; lengkapi bila butuh dev data.
    const adapter = getDatabaseAdapter();
    return NextResponse.json(await adapter.getRevenueAnalytics());
  } catch (error) {
    console.error("Revenue stats error:", error);
    return NextResponse.json({ error: "Gagal mengambil statistik revenue" }, { status: 500 });
  }
}
