import { NextResponse } from "next/server";
import { requireOwnerOnly } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function GET() {
  try {
    const session = await requireOwnerOnly();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const adapter = getDatabaseAdapter();
    // Scoped analytics — anti full-scan: 1 query scoped owner (Sprint 1.1)
    // ponytail: mock/sheets fallback return zeros; isi adapter bila butuh dev data.
    return NextResponse.json(await adapter.getOwnerAnalytics(session.ownerId));
  } catch (error) {
    console.error("Owner analytics error:", error);
    return NextResponse.json(
      { error: "Gagal memuat analytics" },
      { status: 500 },
    );
  }
}
