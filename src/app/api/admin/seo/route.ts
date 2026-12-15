import { NextRequest, NextResponse } from "next/server";
import { requireAdminRole, requireSuperadmin } from "@/lib/auth/guards";
import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import { getDatabaseAdapter } from "@/lib/adapters";

const SETTINGS_FILE = path.join(process.cwd(), "data", "seo-settings.json");

async function readFallback(): Promise<Record<string, unknown>> {
  try {
    const raw = await readFile(SETTINGS_FILE, "utf-8").catch(() => "{}");
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function GET() {
  try {
    const session = await requireAdminRole();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // DB-first, fallback JSON file.
    try {
      const v = await getDatabaseAdapter().getSetting("seo_settings");
      if (v && typeof v === "object") return NextResponse.json({ settings: v });
    } catch {
      // lanjut fallback
    }
    return NextResponse.json({ settings: await readFallback() });
  } catch {
    return NextResponse.json({ settings: {} });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await requireSuperadmin();
    if (!session) return NextResponse.json({ error: "Hanya superadmin" }, { status: 403 });
    const settings = (await request.json()) as Record<string, unknown>;
    // Tulis DB; file JSON tetap ditulis sebagai fallback/seed.
    await getDatabaseAdapter().setSetting("seo_settings", settings);
    try {
      await mkdir(path.dirname(SETTINGS_FILE), { recursive: true });
      await writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2));
    } catch {
      // file fallback gagal — DB sudah tersimpan
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan" }, { status: 500 });
  }
}
