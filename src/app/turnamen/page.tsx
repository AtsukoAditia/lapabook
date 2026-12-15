"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy, Calendar, MapPin, Users, ArrowRight } from "lucide-react";

interface Tournament {
  id: string;
  title: string;
  sport_slug: string;
  area_name: string;
  venue_name: string;
  start_date: string;
  end_date: string;
  registration_fee: number;
  prize_pool: number;
  max_teams: number;
  current_teams: number;
  status: string;
  is_demo?: boolean;
}

const fmt = (n: number) => "Rp " + Number(n || 0).toLocaleString("id-ID");

export default function TurnamenPage() {
  const [items, setItems] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [sport, setSport] = useState("");
  const [area, setArea] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (sport) params.set("sport", sport);
    if (area.trim()) params.set("area", area.trim());
    setLoading(true);
    fetch(`/api/tournaments?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setItems(d.tournaments || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [sport, area]);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 px-4 py-10 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Kompetisi & Hadiah Resmi
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            Turnamen Berhadiah Lapabook
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            Ikuti turnamen olahraga antar tim di daerahmu dan menangkan total hadiah jutaan rupiah.
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
            aria-label="Filter olahraga"
          >
            <option value="">Semua Olahraga</option>
            <option value="futsal">Futsal</option>
            <option value="minisoccer">Mini Soccer</option>
            <option value="badminton">Badminton</option>
            <option value="padel">Padel</option>
            <option value="tenis">Tenis</option>
            <option value="basket">Basket</option>
          </select>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Cari daerah (misal: Jakarta Selatan)"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900"
          />
          <Link
            href="/dashboard/turnamen"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-emerald-600 bg-emerald-50 px-4 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
          >
            Owner? Buat Turnamen di Venue Anda
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Trophy className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
            <p className="mt-3 font-bold text-slate-900">Belum ada turnamen yang cocok</p>
            <p className="mt-1 text-sm text-slate-600">Coba ubah filter olahraga atau daerah.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {items.map((t) => (
              <Link
                key={t.id}
                href={`/turnamen/${t.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-emerald-500 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-800">
                      {t.sport_slug}
                    </span>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                      Total Hadiah {fmt(t.prize_pool)}
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-black text-slate-900 group-hover:text-emerald-700">
                    {t.title}
                  </h2>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span>{t.venue_name} · {t.area_name}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span>{String(t.start_date).slice(0, 10)} s/d {String(t.end_date).slice(0, 10)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span>{t.current_teams} / {t.max_teams} Tim Terdaftar</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-slate-500">Biaya Daftar</p>
                    <p className="text-base font-black text-slate-900">
                      {t.registration_fee > 0 ? fmt(t.registration_fee) : "Gratis"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                    Lihat & Daftar <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
