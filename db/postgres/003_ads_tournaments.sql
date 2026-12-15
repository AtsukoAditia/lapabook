-- Skema Iklan Daerah (Promoted Venue) & Turnamen Berhadiah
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
