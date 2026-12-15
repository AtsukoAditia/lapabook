"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSportVisual } from "@/lib/sport-icons";
import { useEffect, useState } from "react";
import type { Sport, Venue, Court } from "@/lib/types/domain";
import {
  Search,
  MapPin,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  Zap,
  ArrowRight,
  ChevronDown,
  Trophy,
  Clock,
  Sparkles,
  Users,
  CreditCard,
  Building2,
  Smartphone,
} from "lucide-react";

const CANONICAL_SLUGS = new Set([
  "futsal",
  "minisoccer",
  "badminton",
  "padel",
  "tenis",
  "basket",
]);

const DEFAULT_SPORTS: Sport[] = [
  { id: "futsal", slug: "futsal", name: "Futsal", isActive: true },
  { id: "minisoccer", slug: "minisoccer", name: "Mini Soccer", isActive: true },
  { id: "badminton", slug: "badminton", name: "Badminton", isActive: true },
  { id: "padel", slug: "padel", name: "Padel", isActive: true },
  { id: "tenis", slug: "tenis", name: "Tenis", isActive: true },
  { id: "basket", slug: "basket", name: "Basket", isActive: true },
];

const QUICK_SLOTS = [
  {
    jam: "17:00 - 18:00",
    lapangan: "Futsal Lapangan A",
    harga: "Rp 150.000",
    badge: "Tersedia",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
    href: "/cari/futsal",
  },
  {
    jam: "18:00 - 19:00",
    lapangan: "Badminton Hall 1",
    harga: "Rp 85.000",
    badge: "Favorit",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-400/40",
    href: "/cari/badminton",
  },
  {
    jam: "19:00 - 20:00",
    lapangan: "Padel Court 1",
    harga: "Rp 240.000",
    badge: "Bisa DP 50%",
    badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-400/40",
    href: "/cari/padel",
  },
];

const BOOKING_STEPS = [
  {
    num: "01",
    title: "Pilih Olahraga & Jam Main",
    desc: "Cari kota atau langsung tap cabang olahraga. Jam kosong tampil jelas tanpa perlu chat admin.",
    Icon: Calendar,
    accent: "from-emerald-500 to-teal-500",
  },
  {
    num: "02",
    title: "Bayar DP 50% atau Lunas",
    desc: "Pilih bayar pakai QRIS instan, transfer bank, atau lunasi sisanya langsung di kasir lapangan.",
    Icon: CreditCard,
    accent: "from-sky-500 to-cyan-500",
  },
  {
    num: "03",
    title: "Datang & Langsung Main",
    desc: "Tunjukkan kode booking dari HP Anda ke petugas lapangan. Tanpa antre dan jadwal pasti aman.",
    Icon: Smartphone,
    accent: "from-amber-500 to-orange-500",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [sports, setSports] = useState<Sport[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedSport, setSelectedSport] = useState("futsal");
  const [areaQuery, setAreaQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/sports")
        .then((r) => (r.ok ? r.json() : { sports: [] }))
        .then((d) => (d.sports ?? []) as Sport[])
        .catch(() => []),
      fetch("/api/venues")
        .then((r) => (r.ok ? r.json() : { venues: [] }))
        .then((d) => (d.venues ?? []) as Venue[])
        .catch(() => []),
      fetch("/api/courts")
        .then((r) => (r.ok ? r.json() : { courts: [] }))
        .then((d) => (d.courts ?? []) as Court[])
        .catch(() => []),
    ]).then(([s, v, c]) => {
      if (cancelled) return;
      const filtered = s.filter((x) => CANONICAL_SLUGS.has(x.slug) && x.isActive);
      const activeSports = filtered.length
        ? filtered
        : s.filter((x) => x.isActive).slice(0, 6);
      setSports(activeSports);
      if (activeSports[0]?.slug) setSelectedSport(activeSports[0].slug);
      setVenues(v);
      setCourts(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = selectedSport || "futsal";
    const q = areaQuery.trim();
    router.push(q ? `/cari/${slug}?q=${encodeURIComponent(q)}` : `/cari/${slug}`);
  };

  const sportList = sports.length ? sports : DEFAULT_SPORTS;
  const featuredVenues = venues.slice(0, 3);

  return (
    <main id="main-content" className="overflow-x-hidden bg-slate-50">
      {/* ── 1. HERO: Modern Sport Gradient + Pencarian Super Mudah ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 pb-16 pt-12 text-white sm:pb-20 sm:pt-16">
        {/* Animated ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl animate-pulse-soft"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-8 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl animate-float-slow"
        />

        <div className="wrap relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Hero: Headline + 1-Tap Search */}
          <div className="animate-slide-up lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              Booking Lapangan Mudah & Cepat
            </div>

            <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Cari & Booking Lapangan{" "}
              <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">
                Tanpa Ribet
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Lihat jam kosong langsung dari HP, pilih bayar DP 50% atau lunas via QRIS, lalu datang dan langsung main.
            </p>

            {/* Quick Sport Chips (1-tap untuk orang awam & pengguna HP) */}
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Pilih cepat olahraga:
              </p>
              <div className="flex flex-wrap gap-2">
                {sportList.map((sport) => {
                  const active = selectedSport === sport.slug;
                  return (
                    <button
                      key={sport.id}
                      type="button"
                      onClick={() => setSelectedSport(sport.slug)}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-all duration-200 active:scale-95 ${
                        active
                          ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30"
                          : "border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-emerald-400/60 hover:text-white"
                      }`}
                    >
                      {sport.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Card */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-5 rounded-2xl border border-white/15 bg-white p-4 text-slate-900 shadow-2xl sm:p-5"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-4">
                  <label
                    htmlFor="hero-sport"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
                  >
                    Olahraga
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700"
                      aria-hidden="true"
                    />
                    <select
                      id="hero-sport"
                      value={selectedSport}
                      onChange={(e) => setSelectedSport(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:bg-white"
                    >
                      {sportList.map((s) => (
                        <option key={s.id} value={s.slug}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <label
                    htmlFor="hero-area"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
                  >
                    Kota atau Nama Arena
                  </label>
                  <div className="relative">
                    <MapPin
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-700"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-area"
                      type="text"
                      value={areaQuery}
                      onChange={(e) => setAreaQuery(e.target.value)}
                      placeholder="Contoh: Jakarta, Futsal..."
                      className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-emerald-400 hover:to-teal-400 active:scale-95"
                  >
                    Cari Jadwal
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>

            {/* Trust pills */}
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Jadwal Real-Time
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Bayar QRIS / DP 50%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                {venues.length > 0
                  ? `${venues.length} Venue · ${courts.length} Lapangan Aktif`
                  : "Konfirmasi Instan"}
              </span>
            </div>
          </div>

          {/* Right Hero: Floating Interactive Schedule Preview */}
          <div className="animate-slide-up-delay-1 lg:col-span-5">
            <div className="animate-float-slow rounded-2xl border border-white/15 bg-slate-900/90 p-5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Contoh Jadwal Hari Ini
                  </span>
                  <h2 className="mt-0.5 text-base font-bold text-white">
                    Tap slot untuk langsung lihat jadwal
                  </h2>
                </div>
                <Clock className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              </div>

              <div className="mt-4 space-y-2.5">
                {QUICK_SLOTS.map((slot) => (
                  <Link
                    key={slot.jam}
                    href={slot.href}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-slate-800/80"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                        {slot.jam}
                      </p>
                      <p className="truncate text-xs text-slate-400">{slot.lapangan}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">{slot.harga}</p>
                      <span
                        className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${slot.badgeClass}`}
                      >
                        {slot.badge}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 border border-emerald-500/20">
                <span>Bingung cari teman main?</span>
                <Link
                  href="/mabar"
                  className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:text-white"
                >
                  Gabung Mabar <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. PILIH OLAHRAGA: Kartu Berwarna & Interaktif ── */}
      <section className="py-14 sm:py-20">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Langkah 1
              </span>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                Mau main olahraga apa hari ini?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
                Pilih satu cabang olahraga untuk melihat lapangan terdekat dan harganya.
              </p>
            </div>
            <Link
              href="/cari"
              className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600 hover:text-emerald-700 sm:self-auto"
            >
              Lihat Semua Lapangan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-5">
            {sportList.map((sport) => {
              const { Icon, colorClass } = getSportVisual(sport.slug || sport.id);
              return (
                <Link
                  key={sport.id}
                  href={`/cari/${sport.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1.5 hover:border-emerald-500 hover:shadow-lg active:scale-95 sm:p-5"
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${colorClass}`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-emerald-600"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700">
                      {sport.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">Lihat jadwal kosong</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 3. VENUE PILIHAN (Dari DB Live) ── */}
      {featuredVenues.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-14 sm:py-20">
          <div className="wrap">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Arena Populer
                </span>
                <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  Venue lapangan siap dipesan
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
                  Langsung klik venue untuk memilih lapangan dan jam mainnya.
                </p>
              </div>
              <Link
                href="/booking"
                className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500 sm:self-auto"
              >
                Booking Cepat
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {featuredVenues.map((v) => {
                const venueCourts = courts.filter((c) => c.venueId === v.id);
                const minPrice = venueCourts.length
                  ? Math.min(...venueCourts.map((c) => Number(c.basePrice || 0)))
                  : 0;
                return (
                  <Link
                    key={v.id}
                    href={`/venue/${v.id}`}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition-all duration-200 hover:-translate-y-1.5 hover:border-emerald-500 hover:bg-white hover:shadow-xl"
                  >
                    <div>
                      {/* Card Top Banner */}
                      <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 to-emerald-900 px-5 py-4 text-white">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                            <Building2 className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-white">
                              {v.name}
                            </h3>
                            <p className="truncate text-xs text-slate-300">{v.address}</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">
                            {venueCourts.length} Lapangan Aktif
                          </span>
                          <span>
                            {v.openTime && v.closeTime
                              ? `Buka ${v.openTime} - ${v.closeTime}`
                              : "Buka Setiap Hari"}
                          </span>
                        </div>

                        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5">
                          <p className="text-xs text-slate-500">Harga mulai dari</p>
                          <p className="mt-0.5 text-lg font-black text-slate-900">
                            {minPrice > 0
                              ? `Rp ${minPrice.toLocaleString("id-ID")} / jam`
                              : "Lihat tarif di halaman arena"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 bg-white px-5 py-3.5 flex items-center justify-between text-sm font-bold text-emerald-700 group-hover:text-emerald-600">
                      <span>Pilih Jam & Booking</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 4. CARA BOOKING MUDAH 1-2-3 + MABAR ── */}
      <section className="border-t border-slate-200 bg-slate-50 py-14 sm:py-20">
        <div className="wrap">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Panduan Singkat
            </span>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Cara Booking Semudah 1 - 2 - 3
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Baru pertama kali pesan lapangan online? Ikuti 3 langkah praktis ini.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {BOOKING_STEPS.map((step) => {
              const StepIcon = step.Icon;
              return (
                <div
                  key={step.num}
                  className="group relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${step.accent} text-white shadow-md transition-transform duration-200 group-hover:scale-110`}
                    >
                      <StepIcon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="text-3xl font-black text-slate-200 group-hover:text-emerald-200 transition-colors">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 2 Highlight Cards: Mabar & Loyalty */}
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-lg sm:p-8">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Main Bareng (Mabar)
                </div>
                <h3 className="mt-3 text-xl font-black sm:text-2xl">
                  Kurang orang untuk main? Gabung Mabar saja
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Ikut sesi main bareng yang sudah terjadwal atau buat room mabar sendiri dan patungan biaya lapangan dengan mudah.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/mabar"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-bold text-slate-950 transition-all hover:bg-emerald-400"
                >
                  Lihat Jadwal Mabar
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 shadow-sm sm:p-8">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  Poin & Member Lapabook
                </div>
                <h3 className="mt-3 text-xl font-black text-slate-900 sm:text-2xl">
                  Kumpulkan poin setiap kali selesai main
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  Daftar cepat pakai akun Google tanpa ribet isi form panjang. Poin otomatis bertambah setiap transaksi lunas.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-bold text-white transition-all hover:bg-slate-800"
                >
                  Daftar Cepat (Google)
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 transition-all hover:border-slate-900"
                >
                  Masuk Akun
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. FAQ SINGKAT + MITRA VENUE ── */}
      <section className="border-t border-slate-200 bg-white py-14 sm:py-20">
        <div className="wrap grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Pertanyaan Umum
            </span>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              Hal yang sering ditanyakan
            </h2>

            <div className="mt-6 space-y-3">
              {[
                {
                  q: "Apakah harus daftar akun dulu sebelum booking?",
                  a: "Anda bisa daftar atau masuk dalam 1 klik menggunakan akun Google di halaman Login, jadi tidak perlu isi form panjang.",
                },
                {
                  q: "Berapa lama slot booking ditahan saat checkout?",
                  a: "Slot ditahan 15 menit saat Anda melakukan pembayaran QRIS atau transfer, agar tidak diserobot orang lain.",
                },
                {
                  q: "Bisa bayar DP dulu atau bayar di lapangan?",
                  a: "Bisa! Anda dapat memilih bayar lunas, DP 50% di muka, atau pelunasan langsung lewat kasir saat tiba di venue.",
                },
                {
                  q: "Bagaimana kalau mau ganti jadwal (reschedule)?",
                  a: "Jadwal bisa diubah maksimal 72 jam (H-3) sebelum jam main melalui halaman Booking Saya.",
                },
              ].map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition-colors hover:border-emerald-400"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-3 text-left text-sm font-bold text-slate-900 sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-emerald-700 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-200 bg-white px-5 py-4 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white shadow-xl sm:p-8">
              <div>
                <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  Untuk Pemilik Arena
                </span>
                <h3 className="mt-4 text-2xl font-black">
                  Punya lapangan olahraga? Kelola jadwal lebih rapi di Lapabook
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Atur tarif jam sibuk otomatis, terima booking online & walk-in kasir tanpa jadwal bentrok, dan pantau payout langsung dari dashboard.
                </p>
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link
                  href="/dashboard/register"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-bold text-slate-950 transition-all hover:bg-emerald-400"
                >
                  Daftarkan Arena Anda
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/dashboard/login"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-5 text-sm font-semibold text-white transition-all hover:border-emerald-400"
                >
                  Masuk Dashboard & Kasir
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
