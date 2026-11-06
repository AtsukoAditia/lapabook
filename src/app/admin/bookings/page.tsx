"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ClipboardList, Download, RefreshCw, Search, Trash2, Tag,
  User, Phone, Calendar, Coins, Paperclip,
  CheckCircle2, XCircle, Check, Ban, Loader2, ArrowRight,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import Pagination from "@/components/admin/Pagination";
import WhatsAppButton from "@/components/notifications/WhatsAppButton";
import type { Booking } from "@/lib/types/domain";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string }
> = {
  pending: { label: "Menunggu", color: "bg-yellow-100 text-yellow-800" },
  waiting_payment: {
    label: "Tunggu Bayar",
    color: "bg-orange-100 text-orange-800",
  },
  paid: { label: "Dibayar", color: "bg-slate-100 text-accent-primary" },
  confirmed: { label: "Dikonfirmasi", color: "bg-emerald-100 text-emerald-800" },
  rejected: { label: "Ditolak", color: "bg-red-100 text-red-800" },
  cancelled: { label: "Dibatalkan", color: "bg-gray-100 text-gray-800" },
  completed: { label: "Selesai", color: "bg-green-100 text-green-800" },
  no_show: { label: "No Show", color: "bg-stone-100 text-stone-800" },
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchCode, setSearchCode] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 25;

  const fetchBookings = useCallback(async (p: number) => {
    try {
      const res = await fetch(`/api/admin/bookings?page=${p}&limit=${LIMIT}`);
      const data = await res.json();
      // envelope baru: { success, data, pagination }
      return {
        bookings: (data.data ?? []) as Booking[],
        pagination: data.pagination ?? { page: p, limit: LIMIT, total: 0, totalPages: 1 },
      };
    } catch (err) {
      console.error("Failed to fetch bookings:", err);
      return { bookings: [] as Booking[], pagination: { page: p, limit: LIMIT, total: 0, totalPages: 1 } };
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchBookings(page).then(({ bookings: b, pagination }) => {
      if (!cancelled) {
        setBookings(b);
        setTotalPages(pagination.totalPages);
        setTotal(pagination.total);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [page, fetchBookings]);

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Gagal update status");
        return;
      }

      const { bookings: b, pagination } = await fetchBookings(page);
      setBookings(b);
      setTotalPages(pagination.totalPages);
      setTotal(pagination.total);
    } catch (err) {
      console.error("Failed to update:", err);
      alert("Gagal update status");
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmPayment(id: string) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm" }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Gagal konfirmasi pembayaran");
        return;
      }

      const { bookings: b, pagination } = await fetchBookings(page);
      setBookings(b);
      setTotalPages(pagination.totalPages);
      setTotal(pagination.total);
    } catch (err) {
      console.error("Failed to confirm payment:", err);
      alert("Gagal konfirmasi pembayaran");
    } finally {
      setUpdatingId(null);
    }
  }

  async function rejectPayment(id: string) {
    if (!confirm("Tolak bukti pembayaran ini? Booking akan kembali ke status menunggu.")) return;
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/payments/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject" }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Gagal tolak pembayaran");
        return;
      }

      const { bookings: b, pagination } = await fetchBookings(page);
      setBookings(b);
      setTotalPages(pagination.totalPages);
      setTotal(pagination.total);
    } catch (err) {
      console.error("Failed to reject payment:", err);
      alert("Gagal tolak pembayaran");
    } finally {
      setUpdatingId(null);
    }
  }

  function exportCsv() {
    const headers = [
      "bookingCode",
      "customerName",
      "customerPhone",
      "venue",
      "court",
      "date",
      "startTime",
      "endTime",
      "totalPrice",
      "status",
    ];
    const rows = filtered.map((b) => [
      b.bookingCode,
      b.customerName,
      b.customerPhone,
      b.venueId,
      b.courtId,
      b.bookingDate,
      b.startTime,
      b.endTime,
      b.totalPrice,
      b.bookingStatus,
    ]);
    const escape = (v: string | number) => {
      const s = String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ponytail: filter client-side dalam halaman aktif saja (25 rows);
  //           upgrade ke server-side filter query param bila butuh cross-page search.
  const filtered = bookings.filter((b) => {
    if (filterStatus !== "all" && b.bookingStatus !== filterStatus) return false;
    if (searchCode && !b.bookingCode.toLowerCase().includes(searchCode.toLowerCase())) return false;
    if (dateFrom && b.bookingDate < dateFrom) return false;
    if (dateTo && b.bookingDate > dateTo) return false;
    return true;
  });

  // Count by status for filter badges
  const statusCounts = bookings.reduce<Record<string, number>>((acc, b) => {
    acc[b.bookingStatus] = (acc[b.bookingStatus] || 0) + 1;
    return acc;
  }, {});

  return (
    <AdminLayout>
      {/* Header */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-accent-primary via-accent-primary to-accent-primary p-6 shadow-xl sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-black text-white sm:text-3xl">
              <ClipboardList aria-hidden={true} className="h-6 w-6" /> Kelola Booking
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {bookings.length} total booking · {statusCounts.pending ?? 0} menunggu konfirmasi
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 backdrop-blur-sm">
            <button
              disabled={bookings.length === 0}
              onClick={exportCsv}
              className="text-sm font-semibold text-white hover:underline disabled:opacity-40"
            >
              <span className="inline-flex items-center gap-1.5">
                <Download aria-hidden={true} className="h-4 w-4" /> Export CSV
              </span>
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 backdrop-blur-sm">
            <RefreshCw aria-hidden={true} className="h-5 w-5 text-white" />
            <button
              onClick={async () => {
                setLoading(true);
                const { bookings: b, pagination } = await fetchBookings(page);
                setBookings(b);
                setTotalPages(pagination.totalPages);
                setTotal(pagination.total);
                setLoading(false);
              }}
              className="text-sm font-semibold text-white hover:underline"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Search & Date Filter */}
      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari kode booking..."
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-accent-emerald focus:ring-2 focus:ring-accent-emerald/30 outline-none"
            />
            <Search aria-hidden={true} className="h-4 w-4" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Dari Tanggal</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 px-3 text-sm focus:border-accent-emerald focus:ring-2 focus:ring-accent-emerald/30 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Sampai Tanggal</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 px-3 text-sm focus:border-accent-emerald focus:ring-2 focus:ring-accent-emerald/30 outline-none"
            />
          </div>
          {(searchCode || dateFrom || dateTo) && (
            <div className="flex items-end">
              <button
                onClick={() => { setSearchCode(""); setDateFrom(""); setDateTo(""); }}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <Trash2 aria-hidden={true} className="h-3.5 w-3.5" /> Reset
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-4 flex flex-wrap gap-2">
        <FilterChip
          label="Semua"
          count={bookings.length}
          active={filterStatus === "all"}
          onClick={() => setFilterStatus("all")}
          color="bg-slate-600"
        />
        {Object.entries(STATUS_CONFIG).map(([key, { label }]) => (
          (statusCounts[key] ?? 0) > 0 && (
            <FilterChip
              key={key}
              label={label}
              count={statusCounts[key] ?? 0}
              active={filterStatus === key}
              onClick={() => setFilterStatus(key)}
              color={
                key === "pending" ? "bg-amber-500" :
                key === "waiting_payment" ? "bg-accent-emerald" :
                key === "paid" ? "bg-slate-1000" :
                key === "confirmed" ? "bg-emerald-500" :
                key === "rejected" ? "bg-red-500" :
                key === "cancelled" ? "bg-slate-500" :
                key === "completed" ? "bg-green-500" :
                "bg-stone-500"
              }
            />
          )
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white py-16 text-center">
          <ClipboardList aria-hidden={true} className="h-8 w-8 text-slate-400" />
          <p className="text-lg font-bold text-slate-700">Belum ada booking</p>
          <p className="mt-1 text-sm text-slate-500">Booking akan muncul di sini setelah pelanggan melakukan pemesanan</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => {
            const statusCfg = STATUS_CONFIG[booking.bookingStatus] ?? {
              label: booking.bookingStatus,
              color: "bg-gray-100 text-gray-800",
            };

            return (
              <div
                key={booking.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                {/* Status bar top */}
                <div className={`h-1 ${
                  booking.bookingStatus === "confirmed" || booking.bookingStatus === "paid" ? "bg-emerald-500" :
                  booking.bookingStatus === "pending" ? "bg-amber-500" :
                  booking.bookingStatus === "waiting_payment" ? "bg-accent-emerald" :
                  booking.bookingStatus === "rejected" || booking.bookingStatus === "cancelled" ? "bg-red-400" :
                  booking.bookingStatus === "completed" ? "bg-slate-1000" :
                  "bg-slate-300"
                }`} />

                <div className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    {/* Booking Info */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-700">
                          <Tag aria-hidden={true} className="h-3.5 w-3.5" /> {booking.bookingCode}
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusCfg.color}`}>
                          {statusCfg.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100"><User aria-hidden={true} className="h-4 w-4 text-accent-primary" /></span>
                          <div>
                            <p className="text-xs text-slate-500">Pelanggan</p>
                            <p className="text-sm font-semibold text-slate-800">{booking.customerName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-50"><Phone aria-hidden={true} className="h-4 w-4 text-green-600" /></span>
                          <div>
                            <p className="text-xs text-slate-500">Telepon</p>
                            <p className="text-sm font-semibold text-slate-800">{booking.customerPhone}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50"><Calendar aria-hidden={true} className="h-4 w-4 text-purple-600" /></span>
                          <div>
                            <p className="text-xs text-slate-500">Jadwal</p>
                            <p className="text-sm font-semibold text-slate-800">
                              {booking.bookingDate} · {booking.startTime}–{booking.endTime}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50"><Coins aria-hidden={true} className="h-4 w-4 text-emerald-600" /></span>
                          <div>
                            <p className="text-xs text-slate-500">Total</p>
                            <p className="text-sm font-extrabold text-emerald-600">
                              Rp {booking.totalPrice.toLocaleString("id-ID")}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Payment proof */}
                      {booking.paymentProofUrl && (
                        <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">
                          <Paperclip aria-hidden={true} className="h-4 w-4 text-accent-primary" />
                          <span className="text-xs font-medium text-accent-primary">Bukti transfer sudah diupload</span>
                          <a
                            href={booking.paymentProofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto text-xs font-bold text-accent-primary hover:underline"
                          >
                            Lihat Bukti <ArrowRight aria-hidden={true} className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
                      {booking.bookingStatus === "waiting_payment" &&
                        booking.paymentProofUrl && (
                          <>
                            <button
                              disabled={updatingId === booking.id}
                              onClick={() => confirmPayment(booking.id)}
                              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-50"
                            >
                              {updatingId === booking.id ? (
                                <Loader2 aria-hidden={true} className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 aria-hidden={true} className="h-3.5 w-3.5" />
                              )} Konfirmasi Bayar
                            </button>
                            <button
                              disabled={updatingId === booking.id}
                              onClick={() => rejectPayment(booking.id)}
                              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-red-600 hover:to-rose-600 disabled:opacity-50"
                            >
                              <XCircle aria-hidden={true} className="h-3.5 w-3.5" /> Tolak Bayar
                            </button>
                          </>
                      )}
                      {booking.bookingStatus === "pending" && (
                        <>
                          <button
                            disabled={updatingId === booking.id}
                            onClick={() => updateStatus(booking.id, "confirmed")}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-50"
                          >
                            {updatingId === booking.id ? (
                              <Loader2 aria-hidden={true} className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 aria-hidden={true} className="h-3.5 w-3.5" />
                            )} Konfirmasi
                          </button>
                          <button
                            disabled={updatingId === booking.id}
                            onClick={() => updateStatus(booking.id, "rejected")}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-red-600 hover:to-rose-600 disabled:opacity-50"
                          >
                            <XCircle aria-hidden={true} className="h-3.5 w-3.5" /> Tolak
                          </button>
                        </>
                      )}
                      {booking.bookingStatus === "confirmed" && (
                        <>
                          <button
                            disabled={updatingId === booking.id}
                            onClick={() => updateStatus(booking.id, "completed")}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent-primary to-accent-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:from-accent-primary hover:to-accent-primary disabled:opacity-50"
                          >
                            <Check aria-hidden={true} className="h-3.5 w-3.5" /> Selesai
                          </button>
                          <WhatsAppButton
                            bookingId={booking.id}
                            phone={booking.customerPhone}
                            type="confirm"
                            label="WA Konfirmasi"
                          />
                        </>
                      )}
                      {booking.bookingStatus === "completed" && (
                        <WhatsAppButton
                          bookingId={booking.id}
                          phone={booking.customerPhone}
                          type="rating"
                          label="WA Minta Review"
                        />
                      )}
                      {(booking.bookingStatus === "pending" ||
                        booking.bookingStatus === "waiting_payment") && (
                        <button
                          disabled={updatingId === booking.id}
                          onClick={() => updateStatus(booking.id, "cancelled")}
                          className="flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Ban aria-hidden={true} className="h-3.5 w-3.5" /> Batalkan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
    </AdminLayout>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
  color,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
        active
          ? `${color} text-white shadow-md`
          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
      }`}
    >
      {label}
      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/20" : "bg-slate-100"}`}>
        {count}
      </span>
    </button>
  );
}
