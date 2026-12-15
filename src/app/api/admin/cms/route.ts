import { NextRequest, NextResponse } from "next/server";
import { requireAdminRole, requireSuperadmin } from "@/lib/auth/guards";
import { getAllCmsPages, updateCmsPage, CMS_KEYS } from "@/lib/cms";
import { logAudit } from "@/lib/audit";

export async function GET() {
  try {
    const session = await requireAdminRole();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const pages = await getAllCmsPages();
    return NextResponse.json({ success: true, data: pages });
  } catch (error) {
    console.error("CMS GET error:", error);
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await requireSuperadmin();
    if (!session) return NextResponse.json({ error: "Hanya superadmin" }, { status: 403 });

    const body = await request.json();
    const { key, title, body: pageBody } = body;

    if (!key || !(CMS_KEYS as readonly string[]).includes(key)) {
      return NextResponse.json({ error: `Key harus salah satu dari: ${CMS_KEYS.join(", ")}` }, { status: 400 });
    }

    const updated = await updateCmsPage(
      key,
      typeof title === "string" ? title : "",
      typeof pageBody === "string" ? pageBody : "",
      session.email || session.userId || "admin",
    );

    logAudit(
      session.userId || session.email || "admin",
      "superadmin",
      "update_cms",
      "cms_content",
      key,
      { title: updated.title },
    ).catch(() => {});

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("CMS PUT error:", error);
    return NextResponse.json({ error: "Gagal menyimpan" }, { status: 500 });
  }
}
