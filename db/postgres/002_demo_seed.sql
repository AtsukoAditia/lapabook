-- Demo seed idempoten minimal 2 data contoh per fitur
-- Dapat dijalankan langsung ke PostgreSQL container bila tabel masih kosong

-- 1. Pickup Games (Mabar) minimal 2 room demo
INSERT INTO pickup_games (
  id, court_id, host_customer_id, venue_id, title, sport_type,
  scheduled_at, duration_minutes, max_players, current_players,
  price_per_person, total_price, status, description, skill_level
)
SELECT
  'seed-mabar-1',
  (SELECT id FROM courts LIMIT 1),
  (SELECT id FROM customers LIMIT 1),
  (SELECT id FROM venues LIMIT 1),
  'Futsal Santai Malam Ini',
  'futsal',
  NOW() + INTERVAL '1 day',
  120,
  10,
  4,
  30000,
  300000,
  'open',
  'Mabar futsal santai cari tambahan pemain, patungan rata.',
  'all'
WHERE EXISTS (SELECT 1 FROM customers)
ON CONFLICT (id) DO NOTHING;

INSERT INTO pickup_games (
  id, court_id, host_customer_id, venue_id, title, sport_type,
  scheduled_at, duration_minutes, max_players, current_players,
  price_per_person, total_price, status, description, skill_level
)
SELECT
  'seed-mabar-2',
  (SELECT id FROM courts OFFSET 1 LIMIT 1),
  (SELECT id FROM customers LIMIT 1),
  (SELECT id FROM venues LIMIT 1),
  'Badminton Fun Match Weekend',
  'badminton',
  NOW() + INTERVAL '2 days',
  120,
  8,
  3,
  25000,
  200000,
  'open',
  'Main ganda rotasi santai, shuttlecock tersedia.',
  'intermediate'
WHERE EXISTS (SELECT 1 FROM customers)
ON CONFLICT (id) DO NOTHING;

-- 2. Flash Deals minimal 2 promo
INSERT INTO flash_deals (
  id, court_id, slot_date, slot_hour, original_price, discount_price, status, expires_at
)
SELECT
  'seed-flash-1',
  (SELECT id FROM courts LIMIT 1),
  (CURRENT_DATE + INTERVAL '1 day')::date,
  16,
  180000,
  125000,
  'active',
  NOW() + INTERVAL '2 days'
WHERE EXISTS (SELECT 1 FROM courts)
ON CONFLICT (id) DO NOTHING;

INSERT INTO flash_deals (
  id, court_id, slot_date, slot_hour, original_price, discount_price, status, expires_at
)
SELECT
  'seed-flash-2',
  (SELECT id FROM courts OFFSET 1 LIMIT 1),
  (CURRENT_DATE + INTERVAL '1 day')::date,
  15,
  240000,
  180000,
  'active',
  NOW() + INTERVAL '2 days'
WHERE (SELECT COUNT(*) FROM courts) >= 2
ON CONFLICT (id) DO NOTHING;
