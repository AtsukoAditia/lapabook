"use client";

import { useEffect, useState } from "react";
import {
  Building2, BarChart3, AlertTriangle, Calendar, ClipboardList,
  Clock, Coins, CircleDot, CheckCircle2, Zap, Wallet, type LucideIcon,
} from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";

interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  totalRevenue: number;
  totalCourts: number;
  activeCourts: number;
  todayBookings: number;
  todayPendingPayments: number;
  todayRevenue: number;
  todayActiveCourts: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function fetchStats() {
      try {
        const [bookingsRes, courtsRes] = await Promise.all([
          fetch("/api/admin/bookings"),
          fetch("/api/admin/courts"),
        ]);
        const bookingsData = await bookingsRes.json();
        const courtsData = await courtsRes.json();
        const bookings = bookingsData.bookings ?? [];
        const courts = courtsData.courts ?? [];
        if (!cancelled) {
          const today = new Date().toISOString().split("T")[0];
          const todayBookings = bookings.filter(
            (b: { bookingDate: string }) => b.bookingDate === today
          );
          setStats({
            totalBookings: bookings.length,
            pendingBookings: bookings.filter(
              (b: { bookingStatus: string }) => b.bookingStatus === "pending"
            ).length,
            confirmedBookings: bookings.filter(
              (b: { bookingStatus: string }) =>
                b.bookingStatus === "confirmed" || b.bookingStatus === "paid"
            ).length,
            totalRevenue: bookings
              .filter(
                (b: { bookingStatus: string }) =>
                  b.bookingStatus === "confirmed" || b.bookingStatus === "paid"
              )
              .reduce(
                (sum: number, b: { totalPrice: number }) => sum + b.totalPrice,
                0
              ),
            totalCourts: courts.length,
            activeCourts: courts.filter(
              (c: { isActive: boolean }) => c.isActive
            ).length,
            todayBookings: todayBookings.length,
            todayPendingPayments: todayBookings.filter(
              (b: { bookingStatus: string }) => b.bookingStatus === "waiting_payment"
            ).length,
            todayRevenue: todayBookings
              .filter(
                (b: { bookingStatus: string }) =>
                  b.bookingStatus === "confirmed" || b.bookingStatus === "paid"
              )
              .reduce(
                (sum: number, b: { totalPrice: number }) => sum + b.totalPrice,
                0
              ),
            todayActiveCourts: courts.filter(
              (c: { isActive: boolean }) => c.isActive
            ).length,
          });
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }
    fetchStats();
    return () => { cancelled = true; };
  }, []);

  return (
    <AdminLayout>
      {/* Welcome Banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-accent-primary via-accent-primary to-accent-primary p-6 shadow-xl sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-black text-white sm:text-3xl">
              <Building2 aria-hidden={true} className="h-6 w-6" /> Dashboard
            </h1>
            <p className="mt-1 text-sm text-indigo-100">
              Pantau performa venue olahraga kamu secara real-time
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 backdrop-blur-sm">
            <BarChart3 aria-hidden={true} className="h-5 w-5 text-white" />
            <span className="text-sm font-semibold text-white">Live Overview</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 skeleton rounded-2xl" />
          ))}
        </div>
      ) : !stats ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertTriangle aria-hidden={true} className="mx-auto h-10 w-10 text-red-500" />
          <p className="mt-2 font-semibold text-red-700">Gagal memuat data dashboard</p>
          <p className="text-sm text-red-500">Coba refresh halaman</p>
        </div>
      ) : (
        <div className="page-enter page-enter-slide-up">
          {/* Today Stats */}
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-800">
            <Calendar aria-hidden={true} className="h-5 w-5 text-slate-600" /> Hari Ini
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={ClipboardList}
              label="Booking Hari Ini"
              value={stats.todayBookings.toString()}
              gradient="from-accent-cyan to-accent-cyan"
              light="bg-cyan-50 text-cyan-700"
              link="/admin/bookings"
            />
            <StatCard
              icon={Clock}
              label="Pending Pembayaran"
              value={stats.todayPendingPayments.toString()}
              gradient="from-accent-amber to-accent-rose"
              light="bg-amber-50 text-orange-700"
              link="/admin/bookings"
              highlight={stats.todayPendingPayments > 0}
            />
            <StatCard
              icon={Coins}
              label="Pendapatan Hari Ini"
              value={`Rp ${stats.todayRevenue.toLocaleString("id-ID")}`}
              gradient="from-emerald-500 to-green-500"
              light="bg-emerald-50 text-emerald-700"
            />
            <StatCard
              icon={CircleDot}
              label="Lapangan Aktif"
              value={stats.todayActiveCourts.toString()}
              gradient="from-teal-500 to-cyan-500"
              light="bg-teal-50 text-teal-700"
              link="/admin/courts"
            />
          </div>

          {/* Main Stats */}
          <h2 className="mb-3 mt-8 flex items-center gap-2 text-lg font-bold text-slate-800">
            <BarChart3 aria-hidden={true} className="h-5 w-5 text-slate-600" /> Keseluruhan
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              icon={ClipboardList}
              label="Total Booking"
              value={stats.totalBookings.toString()}
              gradient="from-accent-primary to-accent-primary"
              light="bg-slate-100 text-accent-primary"
              link="/admin/bookings"
            />
            <StatCard
              icon={Clock}
              label="Menunggu Konfirmasi"
              value={stats.pendingBookings.toString()}
              gradient="from-accent-amber to-accent-amber"
              light="bg-amber-50 text-amber-700"
              link="/admin/bookings"
              highlight={stats.pendingBookings > 0}
            />
            <StatCard
              icon={CheckCircle2}
              label="Booking Dikonfirmasi"
              value={stats.confirmedBookings.toString()}
              gradient="from-emerald-500 to-teal-500"
              light="bg-emerald-50 text-emerald-700"
            />
            <StatCard
              icon={Coins}
              label="Total Pendapatan"
              value={`Rp ${stats.totalRevenue.toLocaleString("id-ID")}`}
              gradient="from-primary-500 to-primary-600"
              light="bg-primary-50 text-primary-700"
            />
            <StatCard
              icon={Building2}
              label="Total Lapangan"
              value={stats.totalCourts.toString()}
              gradient="from-slate-500 to-slate-600"
              light="bg-slate-100 text-slate-700"
              link="/admin/courts"
            />
            <StatCard
              icon={CircleDot}
              label="Lapangan Aktif"
              value={stats.activeCourts.toString()}
              gradient="from-green-500 to-emerald-500"
              light="bg-green-50 text-green-700"
              link="/admin/courts"
            />
          </div>

          {/* Quick Actions */}
          <div className="mt-8">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <Zap aria-hidden={true} className="h-5 w-5 text-slate-600" /> Aksi Cepat
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <QuickAction href="/admin/bookings" icon={ClipboardList} label="Kelola Booking" color="from-accent-primary to-accent-primary" />
              <QuickAction href="/admin/courts" icon={Building2} label="Kelola Lapangan" color="from-emerald-500 to-teal-500" />
              <QuickAction href="/admin/pricing" icon={Coins} label="Atur Harga" color="from-accent-amber to-accent-amber" />
              <QuickAction href="/admin/commission" icon={Wallet} label="Komisi" color="from-purple-500 to-indigo-500" />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  gradient,
  light,
  link,
  highlight,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  gradient: string;
  light: string;
  link?: string;
  highlight?: boolean;
}) {
  const card = (
    <div className={`group relative overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${highlight ? "border-amber-300 ring-2 ring-amber-200" : "border-slate-200"}`}>
      <div className={`h-1.5 bg-gradient-to-r ${gradient}`} />
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${light}`}>
            <Icon aria-hidden={true} className="h-6 w-6" />
          </div>
          {highlight && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-xs text-white animate-pulse">!</span>
          )}
        </div>
        <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-extrabold text-slate-900">{value}</p>
      </div>
    </div>
  );

  if (link) {
    return <a href={link}>{card}</a>;
  }
  return card;
}

function QuickAction({ href, icon: Icon, label, color }: { href: string; icon: LucideIcon; label: string; color: string }) {
  return (
    <a
      href={href}
      className={`group flex items-center gap-3 rounded-xl bg-gradient-to-r ${color} p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}
    >
      <span className="transition group-hover:scale-110">
        <Icon aria-hidden={true} className="h-6 w-6" />
      </span>
      <span className="text-sm font-bold">{label}</span>
    </a>
  );
}
