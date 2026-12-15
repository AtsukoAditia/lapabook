import { NextResponse } from "next/server";
import { requireAdminMutation } from "@/lib/auth/guards";
import { getDatabaseAdapter } from "@/lib/adapters";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminMutation();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { isVisible } = body;

    if (typeof isVisible !== "boolean") {
      return NextResponse.json({ error: "isVisible harus boolean" }, { status: 400 });
    }

    const adapter = getDatabaseAdapter();
    const review = await adapter.moderateReview(id, isVisible);
    return NextResponse.json({ review });
  } catch (error) {
    console.error("Moderate review error:", error);
    return NextResponse.json({ error: "Gagal memoderasi ulasan" }, { status: 500 });
  }
}
