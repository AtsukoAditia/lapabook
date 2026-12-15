"use client";

import { useEffect, useState } from "react";
import { Zap, Plus, Pause, Play } from "lucide-react";

interface VenueItem {
  id: string;
  name: string;
}

interface AreaItem {
  id: string;
  name: string;
}

interface VenueAd {
  id: string;
  venue_id: string;
  venue_name?: string;
  target_area_name: string;
  headline: string;
  budget: number;
  start_date: string;
  end_date: string;
  status: string;
}

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  active: "bg-emerald-100 text-emerald-800",
  paused: "bg-slate-200 text-slate-700",
  rejected: "bg-red-100 text-red-700",
};

export default function OwnerIklanPage() {
  const [ads, setAds] = useState<VenueAd[]>([]);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [areas, setAreas] = useState<AreaItem[]>([]);
  const [venueId, setVenueId] = useState("");
  const [targetAreaId, setTargetAreaId] = useState("");
  const [targetAreaName, setTargetAreaName] = useState("Semua Daerah");
  const [headline, setHeadline] = useState("");
  const [budget, setBudget] = useState("150000");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => {
    Promise.all([
      fetch("/api/owner/ads").then((r) => r.json()).catch(() => ({ ads: [] })),
      fetch("/api/owner/venues").then((r) => r.json()).catch(() => ({ venues: [] })),
      fetch("/api/areas").then((r) => r.json()).catch(() => ({ areas: [] })),
    ]).then(([a, v, ar]) => {
      setAds(a.ads || []);
      const vList = v.venues || [];
      setVenues(vList);
      if (vList[0]?.id && !venueId) setVenueId(vList[0].id);
      setAreas(ar.areas || ar.data || []);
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
      const res = await fetch("/api/owner/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId,
          targetAreaId: targetAreaId || null,
          targetAreaName,
          headline,
          budget: Number(budget),
          startDate,
          endDate,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMsg(d.error || "Gagal mengajukan iklan");
        return;
      }
      setMsg("Pengajuan iklan berhasil dikirim. Menunggu persetujuan admin.");
      setHeadline("");
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (id: string, action: "pause" | "resume") => {
    await fetch(`/api/owner/ads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Iklan Daerah (Promoted Venue)</h1>
        <p className="text-sm text-slate-600">
          Iklankan lapangan Anda agar tampil di paling atas pencarian pemain pada daerah target.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Zap className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h2 className="text-lg font-bold text-slate-900">Ajukan Iklan Baru</h2>
        </div>

        {msg && (
          <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 border border-emerald-200">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Pilih Venue</label>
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
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Target Daerah</label>
            <select
              value={targetAreaId}
              onChange={(e) => {
                const id = e.target.value;
                setTargetAreaId(id);
                const found = areas.find((x) => x.id === id);
                setTargetAreaName(found ? found.name : "Semua Daerah");
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="">Semua Daerah</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Headline Promo</label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Contoh: Diskon Sore 20% + Free Air Mineral"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Budget (Rp)</label>
            <input
              type="number"
              min={50000}
              step={10000}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Mulai</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">Selesai</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !venueId}
          className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Mengirim..." : "Ajukan Iklan Venue"}
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Daftar Iklan Saya</h2>
        {ads.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Belum ada iklan venue yang diajukan.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {ads.map((ad) => (
              <div
                key={ad.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{ad.venue_name || ad.venue_id}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${STATUS_BADGE[ad.status] || "bg-slate-100"}`}>
                      {ad.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{ad.headline}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Target: {ad.target_area_name} · {String(ad.start_date).slice(0, 10)} s/d {String(ad.end_date).slice(0, 10)} · Budget Rp {Number(ad.budget).toLocaleString("id-ID")}
                  </p>
                </div>
                {ad.status === "active" && (
                  <button
                    type="button"
                    onClick={() => toggleStatus(ad.id, "pause")}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Jeda
                  </button>
                )}
                {ad.status === "paused" && (
                  <button
                    type="button"
                    onClick={() => toggleStatus(ad.id, "resume")}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" /> Aktifkan
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
