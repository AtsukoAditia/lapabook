import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  __pgPool?: Pool;
  __promoTournamentInit?: Promise<void>;
};

export const pool =
  globalForPg.__pgPool ??
  new Pool({ connectionString: process.env.DATABASE_URL });

if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

export async function ensurePromoTournamentTables(): Promise<void> {
  if (!globalForPg.__promoTournamentInit) {
    globalForPg.__promoTournamentInit = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS venue_ads (
          id TEXT PRIMARY KEY,
          venue_id TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          target_area_id TEXT,
          target_area_name TEXT NOT NULL,
          headline TEXT NOT NULL,
          budget INTEGER NOT NULL DEFAULT 150000,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          impressions INTEGER NOT NULL DEFAULT 0,
          clicks INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS tournaments (
          id TEXT PRIMARY KEY,
          venue_id TEXT,
          owner_id TEXT,
          created_by_role TEXT NOT NULL DEFAULT 'owner',
          title TEXT NOT NULL,
          sport_slug TEXT NOT NULL,
          area_name TEXT NOT NULL,
          venue_name TEXT NOT NULL,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          registration_fee INTEGER NOT NULL DEFAULT 0,
          prize_pool INTEGER NOT NULL DEFAULT 0,
          max_teams INTEGER NOT NULL DEFAULT 16,
          current_teams INTEGER NOT NULL DEFAULT 0,
          description TEXT,
          status TEXT NOT NULL DEFAULT 'open',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS tournament_registrations (
          id TEXT PRIMARY KEY,
          tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
          customer_id TEXT,
          team_name TEXT NOT NULL,
          captain_name TEXT NOT NULL,
          captain_phone TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'registered',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      globalForPg.__promoTournamentInit = undefined;
      throw err;
    });
  }
  await globalForPg.__promoTournamentInit;
}

export function getDemoTournaments() {
  const d1 = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
  const d2 = new Date(Date.now() + 8 * 86400000).toISOString().split("T")[0];
  const d3 = new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0];
  const d4 = new Date(Date.now() + 15 * 86400000).toISOString().split("T")[0];

  return [
    {
      id: "demo-turnamen-1",
      venue_id: "venue-greenfield",
      owner_id: "demo-owner-1",
      created_by_role: "owner",
      title: "Lapabook Futsal Cup Jakarta Selatan (Contoh Demo)",
      sport_slug: "futsal",
      area_name: "Jakarta Selatan",
      venue_name: "Greenfield Sports Club",
      start_date: d1,
      end_date: d2,
      registration_fee: 250000,
      prize_pool: 5000000,
      max_teams: 16,
      current_teams: 9,
      description:
        "Turnamen futsal antar tim komunitas 5v5. Total hadiah Rp 5.000.000 + piala & sertifikat juara.",
      status: "open",
      is_demo: true,
    },
    {
      id: "demo-turnamen-2",
      venue_id: null,
      owner_id: null,
      created_by_role: "admin",
      title: "Badminton Open Championship 2026 (Contoh Demo)",
      sport_slug: "badminton",
      area_name: "Jakarta Pusat",
      venue_name: "Arena Badminton Nusantara",
      start_date: d3,
      end_date: d4,
      registration_fee: 150000,
      prize_pool: 3000000,
      max_teams: 24,
      current_teams: 14,
      description:
        "Kejuaraan ganda putra & campuran sistem gugur. Shuttlecock disediakan panitia.",
      status: "open",
      is_demo: true,
    },
  ];
}
