export interface DemoPickupGame {
  id: string;
  court_id: string | null;
  host_customer_id: string;
  venue_id: string | null;
  title: string;
  sport_type: string;
  scheduled_at: string;
  duration_minutes: number;
  max_players: number;
  current_players: number;
  price_per_person: number;
  total_price: number;
  status: string;
  description: string;
  skill_level: string;
  venue_name: string;
  court_name: string;
  host_name: string;
  is_demo: boolean;
}

function futureIso(daysAhead: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export function getDemoPickupGames(): DemoPickupGame[] {
  return [
    {
      id: "demo-mabar-1",
      court_id: null,
      host_customer_id: "demo-host-1",
      venue_id: null,
      title: "Futsal Santai Jumat Malam (Contoh Demo)",
      sport_type: "futsal",
      scheduled_at: futureIso(1, 19),
      duration_minutes: 120,
      max_players: 10,
      current_players: 6,
      price_per_person: 30000,
      total_price: 300000,
      status: "open",
      description:
        "Sesi mabar futsal santai cari 4 pemain tambahan. Rompi & air mineral disiapkan, cocok untuk semua level.",
      skill_level: "all",
      venue_name: "Greenfield Sports Club",
      court_name: "Futsal Indoor A",
      host_name: "Budi Santoso",
      is_demo: true,
    },
    {
      id: "demo-mabar-2",
      court_id: null,
      host_customer_id: "demo-host-2",
      venue_id: null,
      title: "Badminton Fun Match Weekend (Contoh Demo)",
      sport_type: "badminton",
      scheduled_at: futureIso(2, 17),
      duration_minutes: 120,
      max_players: 8,
      current_players: 5,
      price_per_person: 25000,
      total_price: 200000,
      status: "open",
      description:
        "Main ganda rotasi santai 2 jam. Sudah termasuk patungan shuttlecock 2 slop.",
      skill_level: "intermediate",
      venue_name: "Arena Badminton Nusantara",
      court_name: "Badminton Court 2",
      host_name: "Rizky Pratama",
      is_demo: true,
    },
  ];
}

export const DEMO_PICKUP_PARTICIPANTS: Record<
  string,
  Array<{
    id: string;
    pickup_game_id: string;
    customer_id: string;
    customer_name: string;
    is_host: boolean;
    payment_status: string;
    joined_at: string;
  }>
> = {
  "demo-mabar-1": [
    {
      id: "demo-part-1",
      pickup_game_id: "demo-mabar-1",
      customer_id: "demo-host-1",
      customer_name: "Budi Santoso",
      is_host: true,
      payment_status: "paid",
      joined_at: new Date().toISOString(),
    },
    {
      id: "demo-part-2",
      pickup_game_id: "demo-mabar-1",
      customer_id: "demo-user-2",
      customer_name: "Andi Wijaya",
      is_host: false,
      payment_status: "paid",
      joined_at: new Date().toISOString(),
    },
  ],
  "demo-mabar-2": [
    {
      id: "demo-part-3",
      pickup_game_id: "demo-mabar-2",
      customer_id: "demo-host-2",
      customer_name: "Rizky Pratama",
      is_host: true,
      payment_status: "paid",
      joined_at: new Date().toISOString(),
    },
    {
      id: "demo-part-4",
      pickup_game_id: "demo-mabar-2",
      customer_id: "demo-user-3",
      customer_name: "Dina Kartika",
      is_host: false,
      payment_status: "paid",
      joined_at: new Date().toISOString(),
    },
  ],
};

export const DEMO_PICKUP_MESSAGES: Record<
  string,
  Array<{
    id: string;
    pickup_game_id: string;
    sender_id: string;
    sender_name: string;
    message: string;
    created_at: string;
  }>
> = {
  "demo-mabar-1": [
    {
      id: "demo-msg-1",
      pickup_game_id: "demo-mabar-1",
      sender_id: "demo-host-1",
      sender_name: "Budi Santoso",
      message: "Halo teman-teman, kumpul 15 menit sebelum jam main ya!",
      created_at: new Date().toISOString(),
    },
    {
      id: "demo-msg-2",
      pickup_game_id: "demo-mabar-1",
      sender_id: "demo-user-2",
      sender_name: "Andi Wijaya",
      message: "Siap mas, bawa sepatu futsal indoor kan?",
      created_at: new Date().toISOString(),
    },
  ],
  "demo-mabar-2": [
    {
      id: "demo-msg-3",
      pickup_game_id: "demo-mabar-2",
      sender_id: "demo-host-2",
      sender_name: "Rizky Pratama",
      message: "Shuttlecock sudah saya siapkan, tinggal bawa raket masing-masing.",
      created_at: new Date().toISOString(),
    },
  ],
};

export function getDemoFlashDeals() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const slotDate = tomorrow.toISOString().split("T")[0];
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: "demo-deal-1",
      court_id: "demo-court-1",
      court_name: "Futsal Indoor A",
      venue_name: "Greenfield Sports Club",
      venue_address: "Jakarta Selatan",
      slot_date: slotDate,
      slot_hour: 16,
      original_price: 180000,
      discount_price: 125000,
      discount_percent: 31,
      status: "active",
      expires_at: expiresAt,
      is_demo: true,
    },
    {
      id: "demo-deal-2",
      court_id: "demo-court-2",
      court_name: "Padel Court 1",
      venue_name: "South Padel Arena",
      venue_address: "Kemang, Jakarta Selatan",
      slot_date: slotDate,
      slot_hour: 15,
      original_price: 260000,
      discount_price: 195000,
      discount_percent: 25,
      status: "active",
      expires_at: expiresAt,
      is_demo: true,
    },
  ];
}
