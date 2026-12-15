"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Lock, CircleCheck, Banknote, User, X } from "lucide-react";

interface BookingRow {
  id: string;
  bookingCode: string;
  customerName: string;
  courtId: string;
  courtName?: string;
  venueName?: string;
  venueId?: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  bookingStatus: string;
  paymentStatus: string;
}

interface CourtOpt { id: string; name: string; venueId: string; venueName: string }

const HOURS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`); // 06:00–22:00

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function KasirPage() {
  const [date, setDate] = useState(todayStr());
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [courts, setCourts] = useState<CourtOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [slot, setSlot] = useState<{ courtId: string; startTime: string } | null>(null);
  const [guest, setGuest] = useState("");
  const [payType, setPayType] = useState<"cash_full" | "cash_dp">("cash_full");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bRes, cRes, vRes] = await Promise.all([
        fetch(`/api/owner/bookings?status=all`),
        fetch("/api/owner/courts"),
        fetch("/api/owner/venues"),
      ]);
      const bData = await bRes.json();
      if (!bRes.ok) throw new Error(bData.error ?? "Gagal memuat booking");
      const cData = await cRes.json().catch(() => ({}));
      const vData = await vRes.json().catch(() => ({}));
      const rows: BookingRow[] = (bData.bookings ?? []).filter((b: BookingRow) => b.bookingDate === date);
      setBookings(rows);

      const venueMap = new Map<string, string>();
      for (const v of vData.venues ?? []) {
        if (v.id) venueMap.set(v.id, v.name ?? "");
      }
      const courtMap = new Map<string, CourtOpt>();
      for (const c of cData.courts ?? []) {
        if (c.id && c.isActive !== false) {
          courtMap.set(c.id, {
            id: c.id,
            name: c.name ?? c.id,
            venueId: c.venueId ?? "",
            venueName: venueMap.get(c.venueId) ?? "",
          });
        }
      }
      for (const b of bData.bookings ?? []) {
        if (b.courtId && !courtMap.has(b.courtId)) {
          courtMap.set(b.courtId, { id: b.courtId, name: b.courtName ?? b.courtId, venueId: b.venueId ?? "", venueName: b.venueName ?? "" });
        }
      }
      setCourts([...courtMap.values()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const occupied = useMemo(() => {
    const m = new Map<string, BookingRow>(); // courtId|HH -> booking
    for (const b of bookings) {
      if (["cancelled", "expired", "rejected"].includes(b.bookingStatus)) continue;
      const h = b.startTime.slice(0, 2);
      m.set(`${b.courtId}|${h}`, b);
    }
    return m;
  }, [bookings]);

  async function confirmWalkIn() {
    if (!slot || !guest.trim()) { setError("Nama tamu wajib diisi"); return; }
    setBusy(true);
    setError(""); setOk("");
    try {
      const hh = Number(slot.startTime.slice(0, 2));
      const end = `${String(hh + 1).padStart(2, "0")}:00`;
      const res = await fetch("/api/owner/walk-in", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtId: slot.courtId, bookingDate: date, startTime: slot.startTime, endTime: end, customerName: guest.trim(), paymentType: payType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal mengunci slot");
      setOk(`Slot terkunci: ${data.bookingCode}`);
      setSlot(null); setGuest("");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  async function settle(id: string) {
    if (!confirm("Terima pelunasan tunai? Status jadi Lunas.")) return;
    setBusy(true);
    setError(""); setOk("");
    try {
      const res = await fetch("/api/owner/settle", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Gagal settlement");
      setOk("Pelunasan diterima — status Lunas");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  const dpList = bookings.filter(
    (b) => b.paymentStatus === "dp_paid" && !["cancelled", "expired", "rejected"].includes(b.bookingStatus),
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <CalendarClock aria-hidden={true} className="h-6 w-6" /> Kasir Lapangan
        </h1>
        <label className="ml-auto flex items-center gap-2 text-sm font-medium text-slate-700">
          Tanggal
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-slate-900 bg-white" />
        </label>
      </header>

      {error && <p role="alert" className="text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}
      {ok && <p role="status" className="text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">{ok}</p>}

      {/* Settlement antrean DP */}
      {dpList.length > 0 && (
        <section aria-labelledby="settle-h" className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <h2 id="settle-h" className="font-bold text-amber-900 flex items-center gap-2">
            <Banknote aria-hidden={true} className="h-5 w-5" /> Perlu Pelunasan ({dpList.length})
          </h2>
          <ul className="mt-2 space-y-2">
            {dpList.map((b) => (
              <li key={b.id} className="flex items-center gap-3 bg-white rounded-lg px-3 py-2 border border-amber-100">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{b.customerName} · {b.courtName} {b.startTime}</p>
                  <p className="text-xs text-slate-500">{b.bookingCode}</p>
                </div>
                <button onClick={() => settle(b.id)} disabled={busy}
                  className="min-h-[44px] px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer">
                  Terima Pelunasan
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Tape chart */}
      <section aria-labelledby="tape-h" className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <h2 id="tape-h" className="sr-only">Jadwal harian per lapangan</h2>
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Memuat jadwal…</p>
        ) : courts.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Belum ada data lapangan hari ini.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[560px]">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 bg-slate-50 text-left font-semibold text-slate-700 px-3 py-2 border-b min-w-[64px]">Jam</th>
                  {courts.map((c) => (
                    <th key={c.id} scope="col" className="text-left font-semibold text-slate-700 px-2 py-2 border-b border-l min-w-[120px]">
                      {c.name}
                      <span className="block text-xs font-normal text-slate-500">{c.venueName}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HOURS.map((h) => (
                  <tr key={h} className="border-b last:border-0">
                    <th scope="row" className="sticky left-0 bg-slate-50 font-medium text-slate-600 px-3 py-1 tabular-nums">{h}</th>
                    {courts.map((c) => {
                      const b = occupied.get(`${c.id}|${h.slice(0, 2)}`);
                      if (b) {
                        const dp = b.paymentStatus === "dp_paid";
                        return (
                          <td key={c.id} className="px-1 py-1 border-l">
                            <div className={`rounded-lg px-2 py-2 min-h-[44px] flex items-center gap-1 text-xs font-semibold ${dp ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
                              {dp
                                ? <Banknote aria-hidden={true} className="h-4 w-4 shrink-0" />
                                : <Lock aria-hidden={true} className="h-4 w-4 shrink-0" />}
                              <span className="truncate">{b.customerName}</span>
                              {dp && (
                                <button onClick={() => settle(b.id)} aria-label={`Terima pelunasan ${b.customerName}`}
                                  className="ml-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer">
                                  <CircleCheck aria-hidden={true} className="h-5 w-5" />
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      }
                      return (
                        <td key={c.id} className="px-1 py-1 border-l">
                          <button onClick={() => { setSlot({ courtId: c.id, startTime: h }); setGuest(""); }}
                            aria-label={`Blokir walk-in ${c.name} jam ${h}`}
                            className="w-full min-h-[44px] rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer text-xs font-medium">
                            + Walk-in
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="px-4 py-3 text-xs text-slate-500 border-t">Ketuk slot kosong untuk kunci walk-in ≤3 detik. Kuning = DP, hijau = lunas/terisi.</p>
      </section>

      {/* Sheet walk-in */}
      {slot && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="wi-h">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSlot(null)} />
          <div className="relative bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-2">
              <h2 id="wi-h" className="font-bold text-slate-900">Kunci Walk-In · {slot.startTime}</h2>
              <button onClick={() => setSlot(null)} aria-label="Tutup"
                className="ml-auto min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-slate-100 cursor-pointer">
                <X aria-hidden={true} className="h-5 w-5" />
              </button>
            </div>
            <label htmlFor="wi-name" className="block mt-4 text-sm font-medium text-slate-700">
              <User aria-hidden={true} className="inline h-4 w-4 mr-1" />Nama tamu
            </label>
            <input id="wi-name" value={guest} onChange={(e) => setGuest(e.target.value)} placeholder="Nama singkat tamu"
              autoComplete="off" className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-slate-900" />
            <div role="group" aria-label="Tipe pembayaran" className="mt-3 grid grid-cols-2 gap-2">
              {(["cash_full", "cash_dp"] as const).map((t) => (
                <button key={t} type="button" onClick={() => setPayType(t)} aria-pressed={payType === t}
                  className={`min-h-[44px] rounded-lg font-semibold text-sm border transition-colors cursor-pointer ${payType === t ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`}>
                  {t === "cash_full" ? "Lunas Tunai" : "DP Tunai"}
                </button>
              ))}
            </div>
            <button onClick={confirmWalkIn} disabled={busy || !guest.trim()}
              className="mt-4 w-full min-h-[48px] rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer">
              {busy ? "Mengunci…" : "Kunci Slot"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
