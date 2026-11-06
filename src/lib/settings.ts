import { readFile } from "fs/promises";
import path from "path";
import { getDatabaseAdapter } from "@/lib/adapters";

const SETTINGS_FILE = path.join(process.cwd(), "data", "seo-settings.json");

async function readJsonFallback(): Promise<Record<string, unknown>> {
  try {
    const raw = await readFile(SETTINGS_FILE, "utf-8");
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

// DB-first, fallback JSON file (ponytail: file dihapus bila semua env sudah DB).
export async function getSettingDBFirst<T = unknown>(key: string): Promise<T | null> {
  try {
    const v = await getDatabaseAdapter().getSetting(key);
    if (v !== null && v !== undefined) return v as T;
  } catch {
    // DB down/corrupt — fallback file
  }
  if (key === "seo_settings") {
    const file = await readJsonFallback();
    return (Object.keys(file).length ? file : null) as T | null;
  }
  return null;
}

export async function getSeoSettingsDBFirst(): Promise<Record<string, unknown>> {
  const v = await getSettingDBFirst<Record<string, unknown>>("seo_settings");
  return v ?? {};
}
