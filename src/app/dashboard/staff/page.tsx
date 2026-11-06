"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, UserPlus, Trash2, Store } from "lucide-react";

interface StaffRow {
  id: string;
  name: string;
  email: string;
  assignedVenueIds: string[];
  isActive: boolean;
  createdAt: string;
}

interface VenueOpt {
  id: string;
  name: string;
}

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [venues, setVenues] = useState<VenueOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", assignedVenueIds: [] as string[] });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/owner/staff");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal memuat staf");
      setStaff(data.staff ?? []);
      setVenues(data.venues ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function toggleVenue(id: string) {
    setForm((f) => ({
      ...f,
      assignedVenueIds: f.assignedVenueIds.includes(id)
        ? f.assignedVenueIds.filter((v) => v !== id)
        : [...f.assignedVenueIds, id],
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setOk("");
    try {
      const res = await fetch("/api/owner/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal membuat staf");
      setOk(`Akun kasir ${data.staff.email} dibuat`);
      setForm({ name: "", email: "", password: "", assignedVenueIds: [] });
      load();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Gagal");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus akun kasir ini?")) return;
    const res = await fetch(`/api/owner/staff?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setOk("Akun kasir dihapus");
      load();
    } else {
      const data = await res.json();
      setError(data.error ?? "Gagal menghapus");
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Users aria-hidden={true} className="h-6 w-6" /> Staf Kasir
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Akun penjaga lapangan (role <code>venue_staff</code>). Staf hanya akses kasir &amp; booking venue yang ditugaskan — tanpa payout &amp; analitik.
        </p>
      </header>

      {error && <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}
      {ok && <p role="status" className="text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">{ok}</p>}

      <section aria-labelledby="staff-form-h" className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 id="staff-form-h" className="font-bold text-slate-900 flex items-center gap-2">
          <UserPlus aria-hidden={true} className="h-5 w-5" /> Tambah Kasir
        </h2>
        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-name" className="block text-sm font-medium text-slate-700">Nama</label>
            <input id="st-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-slate-900" placeholder="Nama kasir" autoComplete="name" />
          </div>
          <div>
            <label htmlFor="st-email" className="block text-sm font-medium text-slate-700">Email login</label>
            <input id="st-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-slate-900" placeholder="kasir@venue.id" autoComplete="email" />
          </div>
          <div>
            <label htmlFor="st-pass" className="block text-sm font-medium text-slate-700">Password</label>
            <input id="st-pass" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-slate-900" placeholder="Min. 6 karakter" autoComplete="new-password" />
          </div>
          <div>
            <span id="st-venues-l" className="block text-sm font-medium text-slate-700">Venue yang ditugaskan</span>
            <div role="group" aria-labelledby="st-venues-l" className="mt-2 flex flex-wrap gap-2">
              {venues.length === 0 && <p className="text-sm text-slate-500">Belum ada venue.</p>}
              {venues.map((v) => {
                const on = form.assignedVenueIds.includes(v.id);
                return (
                  <button key={v.id} type="button" onClick={() => toggleVenue(v.id)} aria-pressed={on}
                    className={`min-h-[44px] px-4 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${on ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300"}`}>
                    <Store aria-hidden={true} className="inline h-4 w-4 mr-1" />{v.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving || form.assignedVenueIds.length === 0}
              className="min-h-[44px] px-6 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer">
              {saving ? "Menyimpan…" : "Buat Akun Kasir"}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="staff-list-h" className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 id="staff-list-h" className="font-bold text-slate-900">Daftar Kasir ({staff.length})</h2>
        {loading ? (
          <p className="text-sm text-slate-500 mt-3">Memuat…</p>
        ) : staff.length === 0 ? (
          <p className="text-sm text-slate-500 mt-3">Belum ada akun kasir. Tambahkan lewat form di atas.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {staff.map((s) => (
              <li key={s.id} className="py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0" aria-hidden={true}>
                  <span className="font-bold text-emerald-800">{(s.name || "K")[0].toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">{s.name}</p>
                  <p className="text-sm text-slate-500 truncate">{s.email} · {s.assignedVenueIds.length} venue</p>
                </div>
                <button onClick={() => remove(s.id)} aria-label={`Hapus kasir ${s.name}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
                  <Trash2 aria-hidden={true} className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
