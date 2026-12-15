import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function GET() {
  try {
    const session = await requireAdminRole();
    if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const adapter = getDatabaseAdapter();
    const owners = await adapter.getVenueOwners();
    return NextResponse.json({ owners });
  } catch (error) {
    console.error("Error fetching owners:", error);
    return NextResponse.json({ error: "Gagal memuat data owner" }, { status: 500 });
  }
}
