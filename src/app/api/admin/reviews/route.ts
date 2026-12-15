import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function GET() {
  const session = await requireAdminRole();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const adapter = getDatabaseAdapter();
    const reviews = await adapter.getPendingReviews();
    return NextResponse.json({ reviews });
  } catch (error) {
    console.error("Admin reviews error:", error);
    return NextResponse.json({ error: "Gagal mengambil data ulasan" }, { status: 500 });
  }
}
