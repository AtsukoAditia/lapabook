"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, ClipboardList, LandPlot, Building2, TrendingUp, Settings, Wallet, Zap, LogOut, Menu, Users } from "lucide-react";

interface OwnerLayoutProps {
  children: React.ReactNode;
}

interface OwnerSession {
  role: string;
  userId: string;
  email: string;
  ownerId: string;
  assignedVenueIds?: string[];
}

const ownerNav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/dashboard/kasir", label: "Kasir", icon: Zap },
  { href: "/dashboard/bookings", label: "Booking", icon: ClipboardList },
  { href: "/dashboard/courts", label: "Lapangan", icon: LandPlot },
  { href: "/dashboard/venues", label: "Venue Saya", icon: Building2 },
  { href: "/dashboard/staff", label: "Staf Kasir", icon: Users },
  { href: "/dashboard/analytics", label: "Analytics", icon: TrendingUp },
  { href: "/dashboard/iklan", label: "Iklan Daerah", icon: Zap },
  { href: "/dashboard/turnamen", label: "Turnamen", icon: BarChart3 },
  { href: "/dashboard/payouts", label: "Penarikan", icon: Wallet },
  { href: "/dashboard/settings", label: "Pengaturan", icon: Settings },
];

const staffNav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard/kasir", label: "Kasir", icon: Zap },
  { href: "/dashboard/bookings", label: "Booking", icon: ClipboardList },
  { href: "/dashboard/courts", label: "Lapangan", icon: LandPlot },
];

export default function OwnerLayout({ children }: OwnerLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<OwnerSession | null>(null);
  const [loading, setLoading] = useState(() => pathname !== "/dashboard/login" && pathname !== "/dashboard/register");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (pathname === "/dashboard/login" || pathname === "/dashboard/register") {
      setLoading(false);
      return;
    }

    let cancelled = false;
    // FIX: Use dedicated owner session endpoint to avoid admin-token shadowing
    // This endpoint only checks owner_auth_token cookie
    fetch("/api/auth/owner/session")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (!data.user || (data.user.role !== "owner" && data.user.role !== "venue_staff")) {
          router.replace("/dashboard/login");
          return;
        }
        setSession(data.user);
        // Kasir langsung ke /dashboard/kasir; blokir payout/analytics/settings/staff/analitik
        if (data.user.role === "venue_staff" && ["/dashboard", "/dashboard/payouts", "/dashboard/analytics", "/dashboard/settings", "/dashboard/staff", "/dashboard/venues"].some((p) => pathname === p || pathname.startsWith(p + "/"))) {
          router.replace("/dashboard/kasir");
        }
      })
      .catch(() => {
        if (!cancelled) router.replace("/dashboard/login");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [pathname, router]);

  // Login/register pages — no sidebar
  if (pathname === "/dashboard/login" || pathname === "/dashboard/register") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile header */}
      <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
            <Zap aria-hidden={true} className="h-4 w-4 text-white" />
          </div>
          <span className="font-black text-gray-900">Owner</span>
        </Link>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Buka tutup menu navigasi" aria-expanded={sidebarOpen} className="flex items-center justify-center min-w-[44px] min-h-[44px] p-2 rounded-lg hover:bg-gray-100">
          <Menu aria-hidden={true} className="w-6 h-6" />
        </button>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-gray-200 transform transition-transform
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0
        `}>
          <div className="p-6 border-b border-gray-100">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md">
                <Zap aria-hidden={true} className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="font-black text-gray-900 text-lg">Lapabook</h1>
                <p className="text-xs text-gray-500">Owner Dashboard</p>
              </div>
            </Link>
          </div>

          <nav className="p-4 space-y-1">
            {(session.role === "venue_staff" ? staffNav : ownerNav).map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 shadow-sm"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  <item.icon aria-hidden={true} className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100">
            <div className="flex items-center gap-3 px-4 py-2">
              <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                <span className="text-emerald-700 font-bold text-sm">{(session.email || 'O')[0].toUpperCase()}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{session.email}</p>
                <p className="text-xs text-gray-500">{session.role === "venue_staff" ? "Kasir" : "Owner"}</p>
              </div>
              <button
                onClick={async () => {
                  try { await fetch("/api/auth/owner/logout", { method: "POST" }); } catch {}
                  document.cookie = "owner_auth_token=; path=/; max-age=0";
                  // Also clear any stale admin token that may shadow? No — keep admin separate
                  router.replace("/dashboard/login");
                }}
                className="text-gray-400 hover:text-red-500 transition-colors"
                title="Logout"
              >
                <LogOut aria-hidden={true} className="h-5 w-5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Main content */}
        <main className="flex-1 min-h-screen lg:ml-0">
          <div className="p-6 lg:p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
