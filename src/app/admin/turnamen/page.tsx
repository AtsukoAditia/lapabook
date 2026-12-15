"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Trophy, Plus } from "lucide-react";

interface AdminTournament {
  id: string;
  title: string;
  sport_slug: string;
  area_name: string;
  venue_name: string;
  start_date: string;
  end_date: string;
  prize_pool: number;
  max_teams: number;
  current_teams: number;
  status: string;
}

export default function AdminTurnamenPage() {
  const [items, setItems] = useState<AdminTournament[]>([]);
  const [title, setTitle] = useState("");
  const [sportSlug, setSportSlug] = useState("futsal");
  const [areaName, setAreaName] = useState("Jakarta Selatan");
  const [venueName, setVenueName] = useState("Lapabook Official Arena");
  const [startDate, setStartDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 8 * 86400000).toISOString().split("T")[0]);
  const [registrationFee, setRegistrationFee] = useState("200000");
  const [prizePool, setPrizePool] = useState("10000000");
  const [maxTeams, setMaxTeams] = useState("16");
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    fetch("/api/admin/tournaments")
      .then((r) => r.json())
      .then((d) => setItems(d.tournaments || []))
      .catch(() => setItems([]));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/tournaments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          sportSlug,
          areaName,
          venueName,
          startDate,
          endDate,
          registrationFee: Number(registrationFee),
          prizePool: Number(prizePool),
          maxTeams: Number(maxTeams),
        }),
      });
      if (res.ok) {
        setTitle("");
        load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const setStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/tournaments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Kelola Turnamen Berhadiah</h1>
          <p className="text-sm text-slate-600">
            Buat turnamen resmi Lapabook atau kelola status turnamen dari seluruh venue mitra.
          </p>
        </div>

        <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Buat Turnamen Resmi</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul turnamen"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <select
              value={sportSlug}
              onChange={(e) => setSportSlug(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="futsal">Futsal</option>
              <option value="minisoccer">Mini Soccer</option>
              <option value="badminton">Badminton</option>
              <option value="padel">Padel</option>
              <option value="tenis">Tenis</option>
              <option value="basket">Basket</option>
            </select>
            <input
              type="text"
              required
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder="Daerah"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              required
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
              placeholder="Nama venue"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="number"
              value={prizePool}
              onChange={(e) => setPrizePool(e.target.value)}
              placeholder="Total hadiah"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="number"
              value={registrationFee}
              onChange={(e) => setRegistrationFee(e.target.value)}
              placeholder="Biaya daftar"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="number"
              value={maxTeams}
              onChange={(e) => setMaxTeams(e.target.value)}
              placeholder="Kuota tim"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Menyimpan..." : "Buat Turnamen"}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Daftar Semua Turnamen</h2>
          <div className="mt-4 space-y-3">
            {items.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="font-bold text-slate-900">{t.title}</p>
                  <p className="text-xs text-slate-600">
                    {t.venue_name} ({t.area_name}) · Hadiah Rp {Number(t.prize_pool).toLocaleString("id-ID")} · {t.current_teams}/{t.max_teams} Tim
                  </p>
                </div>
                <select
                  value={t.status}
                  onChange={(e) => setStatus(t.id, e.target.value)}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold"
                >
                  <option value="open">Open</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
