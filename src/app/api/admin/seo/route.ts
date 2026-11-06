import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, ADMIN_TOKEN_NAME } from "@/lib/auth/jwt";
import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import { getDatabaseAdapter } from "@/lib/adapters";

const SETTINGS_FILE = path.join(process.cwd(), "data", "seo-settings.json");

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_TOKEN_NAME)?.value;
  if (!token) return null;
  const session = await verifyToken(token);
  if (!session || !["admin", "super_admin"].includes(session.role)) return null;
  return session;
}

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
    const session = await requireAdmin();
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
    const session = await requireAdmin();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
