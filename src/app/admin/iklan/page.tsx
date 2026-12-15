"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Check, Pause, X } from "lucide-react";

interface AdminAd {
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

const BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  active: "bg-emerald-100 text-emerald-800",
  paused: "bg-slate-200 text-slate-700",
  rejected: "bg-red-100 text-red-700",
};

export default function AdminIklanPage() {
  const [ads, setAds] = useState<AdminAd[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/ads")
      .then((r) => r.json())
      .then((d) => setAds(d.ads || []))
      .catch(() => setAds([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: "active" | "paused" | "rejected") => {
    await fetch(`/api/admin/ads/${id}`, {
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
          <h1 className="text-2xl font-black text-slate-900">Kelola Iklan Venue per Daerah</h1>
          <p className="text-sm text-slate-600">
            Setujui atau jeda iklan venue agar muncul di posisi teratas pencarian pemain di daerah target.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          {loading ? (
            <p className="text-sm text-slate-500">Memuat data iklan...</p>
          ) : ads.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada pengajuan iklan venue.</p>
          ) : (
            <div className="space-y-3">
              {ads.map((ad) => (
                <div
                  key={ad.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{ad.venue_name || ad.venue_id}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${BADGE[ad.status] || "bg-slate-100"}`}>
                        {ad.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{ad.headline}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Daerah: {ad.target_area_name} · {String(ad.start_date).slice(0, 10)} s/d {String(ad.end_date).slice(0, 10)} · Rp {Number(ad.budget).toLocaleString("id-ID")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ad.status !== "active" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(ad.id, "active")}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Aktifkan
                      </button>
                    )}
                    {ad.status === "active" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(ad.id, "paused")}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
                      >
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Jeda
                      </button>
                    )}
                    {ad.status !== "rejected" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(ad.id, "rejected")}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-500"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" /> Tolak
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
