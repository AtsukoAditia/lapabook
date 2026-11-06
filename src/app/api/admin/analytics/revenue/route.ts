import { NextResponse } from "next/server";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function GET() {
  try {
    // SQL aggregate di adapter — anti full-scan (Sprint 1.3)
    // ponytail: mock/sheets fallback ringkas; lengkapi bila butuh dev data.
    const adapter = getDatabaseAdapter();
    return NextResponse.json(await adapter.getRevenueAnalytics());
  } catch (error) {
    console.error("Revenue stats error:", error);
    return NextResponse.json({ error: "Gagal mengambil statistik revenue" }, { status: 500 });
  }
}
