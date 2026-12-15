"use client";

import { useEffect, useState } from "react";
import { Trophy, Plus } from "lucide-react";

interface VenueItem {
  id: string;
  name: string;
}

interface TournamentItem {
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
}

export default function OwnerTurnamenPage() {
  const [items, setItems] = useState<TournamentItem[]>([]);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [venueId, setVenueId] = useState("");
  const [title, setTitle] = useState("");
  const [sportSlug, setSportSlug] = useState("futsal");
  const [areaName, setAreaName] = useState("Jakarta Selatan");
  const [startDate, setStartDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 8 * 86400000).toISOString().split("T")[0]);
  const [registrationFee, setRegistrationFee] = useState("250000");
  const [prizePool, setPrizePool] = useState("5000000");
  const [maxTeams, setMaxTeams] = useState("16");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    Promise.all([
      fetch("/api/owner/tournaments").then((r) => r.json()).catch(() => ({ tournaments: [] })),
      fetch("/api/owner/venues").then((r) => r.json()).catch(() => ({ venues: [] })),
    ]).then(([t, v]) => {
      setItems(t.tournaments || []);
      const vList = v.venues || [];
      setVenues(vList);
      if (vList[0]?.id && !venueId) setVenueId(vList[0].id);
    });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/owner/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId,
          title,
          sportSlug,
          areaName,
          startDate,
          endDate,
          registrationFee: Number(registrationFee),
          prizePool: Number(prizePool),
          maxTeams: Number(maxTeams),
          description,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg(d.error || "Gagal membuat turnamen");
        return;
      }
      setMsg("Turnamen berhadiah berhasil dibuat dan langsung tampil di halaman /turnamen.");
      setTitle("");
      setDescription("");
      load();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Turnamen Berhadiah Venue</h1>
        <p className="text-sm text-slate-600">
          Buat turnamen berhadiah di venue Anda untuk menarik tim dan pemain baru di daerah Anda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Buat Turnamen Baru</h2>
        </div>

        {msg && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Venue Penyelenggara</label>
            <select
              value={venueId}
              onChange={(e) => setVenueId(e.target.value)}
              required
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Cabang Olahraga</label>
            <select
              value={sportSlug}
              onChange={(e) => setSportSlug(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="futsal">Futsal</option>
              <option value="minisoccer">Mini Soccer</option>
              <option value="badminton">Badminton</option>
              <option value="padel">Padel</option>
              <option value="tenis">Tenis</option>
              <option value="basket">Basket</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Judul Turnamen</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Greenfield Futsal Cup 2026"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Daerah / Kota</label>
            <input
              type="text"
              required
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Total Hadiah (Rp)</label>
            <input
              type="number"
              min={0}
              value={prizePool}
              onChange={(e) => setPrizePool(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Biaya Daftar</label>
              <input
                type="number"
                min={0}
                value={registrationFee}
                onChange={(e) => setRegistrationFee(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Kuota Tim</label>
              <input
                type="number"
                min={4}
                value={maxTeams}
                onChange={(e) => setMaxTeams(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Tanggal Mulai</label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Tanggal Selesai</label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Deskripsi & Hadiah</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail format pertandingan, pembagian juara 1/2/3, dan syarat peserta"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !venueId}
          className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Menyimpan..." : "Terbitkan Turnamen"}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Turnamen Venue Saya</h2>
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada turnamen yang dibuat.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {items.map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{t.title}</span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold uppercase text-emerald-800">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {t.sport_slug.toUpperCase()} · {t.area_name} · Hadiah Rp {Number(t.prize_pool).toLocaleString("id-ID")} · {t.current_teams}/{t.max_teams} Tim
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
