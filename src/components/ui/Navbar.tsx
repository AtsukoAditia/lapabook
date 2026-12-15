"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Home,
  Calendar,
  User,
  Star,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  LogIn,
  ChevronDown,
  Menu,
  X,
  Users,
  Trophy,
} from "lucide-react";

type SessionUser = {
  role: string;
  userId?: string;
  id?: string;
  name: string;
  email?: string;
  points?: number;
};

const ADMIN_ROLES = new Set(["admin", "super_admin", "staff", "ops_admin", "superadmin"]);

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ctx = pathname.startsWith("/dashboard") ? "?context=owner" : "";
    fetch(`/api/auth/session${ctx}`)
      .then((r) => r.json())
      .then((data) => {
        setUser(data.user || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [pathname]);

  const handleLogout = async () => {
    const endpoint = user && ADMIN_ROLES.has(user.role)
      ? "/api/auth/admin/logout"
      : user?.role === "owner" || user?.role === "venue_staff"
        ? "/api/auth/owner/logout"
        : "/api/auth/customer/logout";
    await fetch(endpoint, { method: "POST" });
    setUser(null);
    window.location.href = "/";
  };

  if (pathname.startsWith("/admin")) return null;

  const isAdmin = Boolean(user && ADMIN_ROLES.has(user.role));
  const isOwner = user?.role === "owner";
  const isStaff = user?.role === "venue_staff";

  return (
    <header className="nav sticky top-0 z-50 h-[72px] border-b border-slate-200 bg-white">
      <a
        href="#main-content"
        aria-label="Skip ke konten utama"
        className="skip-link"
      >
        Lewati ke konten utama
      </a>
      <div className="wrap flex h-full items-center justify-between">

        {/* Brand */}
        <Link href="/" className="inline-flex min-h-[44px] items-center gap-2.5">
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="h-9 w-9 shrink-0"
          >
            <rect width="36" height="36" rx="8" fill="#0f172a" />
            <path
              d="M20 8L11 19h7l-2 9 9-11h-7l2-9z"
              stroke="#10b981"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-xl font-black tracking-tight text-accent-primary">
            Lapabook
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Navigasi desktop" className="hidden items-center gap-1 md:flex">
          <NavLink href="/" active={pathname === "/"}>
            <Home className="h-4 w-4" aria-hidden="true" /> Beranda
          </NavLink>
          <NavLink href="/cari" active={pathname.startsWith("/cari") || pathname.startsWith("/booking")}>
            <Calendar className="h-4 w-4" aria-hidden="true" /> Lapangan
          </NavLink>
          <NavLink href="/mabar" active={pathname.startsWith("/mabar")}>
            <Users className="h-4 w-4" aria-hidden="true" /> Mabar
          </NavLink>
          <NavLink href="/turnamen" active={pathname.startsWith("/turnamen")}>
            <Trophy className="h-4 w-4" aria-hidden="true" /> Turnamen
          </NavLink>
        </nav>

        {/* Right side */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-11 w-28 rounded-lg bg-slate-100" />
          ) : user ? (
            <div className="flex items-center gap-3">
              {user.role === "customer" && user.points !== undefined && (
                <Link
                  href="/profile"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-sm font-semibold text-slate-900 hover:bg-amber-100 transition-colors"
                >
                  <Star className="h-4 w-4 fill-amber-500 text-amber-600" aria-hidden="true" />
                  {user.points.toLocaleString("id-ID")} Poin
                </Link>
              )}
              <div className="relative group">
                <button
                  type="button"
                  aria-haspopup="menu"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-accent-primary">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span>{user.name}</span>
                  <ChevronDown className="h-4 w-4 text-slate-600" aria-hidden="true" />
                </button>
                <div
                  role="menu"
                  className="invisible absolute right-0 top-full mt-1 w-52 rounded-lg border border-slate-200 bg-white py-2 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
                >
                  {user.role === "customer" && (
                    <>
                      <Link href="/profile" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <User className="h-4 w-4" aria-hidden="true" /> Profil saya
                      </Link>
                      <Link href="/profile/bookings" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <ClipboardList className="h-4 w-4" aria-hidden="true" /> Booking saya
                      </Link>
                      <Link href="/profile/mabar" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <Users className="h-4 w-4" aria-hidden="true" /> Mabar saya
                      </Link>
                    </>
                  )}
                  {isAdmin && (
                    <Link href="/admin" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Dashboard admin
                    </Link>
                  )}
                  {isOwner && (
                    <Link href="/dashboard" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Dashboard owner
                    </Link>
                  )}
                  {isStaff && (
                    <Link href="/dashboard/kasir" role="menuitem" className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Kasir lapangan
                    </Link>
                  )}
                  <hr className="my-1 border-slate-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Keluar akun
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center px-3 text-sm font-semibold text-slate-700 hover:text-accent-primary transition-colors"
              >
                Masuk akun
              </Link>
              <Link
                href="/booking"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent-emerald px-5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                Booking sekarang
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="nav__toggle inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        >
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white shadow-lg md:hidden">
          <div className="wrap space-y-1 py-4">
            <MobileNavLink href="/" onClick={() => setMobileOpen(false)}>
              <Home className="h-4 w-4" aria-hidden="true" /> Beranda
            </MobileNavLink>
            <MobileNavLink href="/cari" onClick={() => setMobileOpen(false)}>
              <Calendar className="h-4 w-4" aria-hidden="true" /> Lapangan
            </MobileNavLink>
            <MobileNavLink href="/mabar" onClick={() => setMobileOpen(false)}>
              <Users className="h-4 w-4" aria-hidden="true" /> Mabar
            </MobileNavLink>
            <MobileNavLink href="/turnamen" onClick={() => setMobileOpen(false)}>
              <Trophy className="h-4 w-4" aria-hidden="true" /> Turnamen
            </MobileNavLink>

            {user ? (
              <>
                <hr className="my-2 border-slate-200" />
                {user.role === "customer" && (
                  <>
                    <MobileNavLink href="/profile" onClick={() => setMobileOpen(false)}>
                      <User className="h-4 w-4" aria-hidden="true" /> Profil saya
                    </MobileNavLink>
                    <MobileNavLink href="/profile/bookings" onClick={() => setMobileOpen(false)}>
                      <ClipboardList className="h-4 w-4" aria-hidden="true" /> Booking saya
                    </MobileNavLink>
                    <MobileNavLink href="/profile/mabar" onClick={() => setMobileOpen(false)}>
                      <Users className="h-4 w-4" aria-hidden="true" /> Mabar saya
                    </MobileNavLink>
                  </>
                )}
                {isAdmin && (
                  <MobileNavLink href="/admin" onClick={() => setMobileOpen(false)}>
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Dashboard admin
                  </MobileNavLink>
                )}
                {isOwner && (
                  <MobileNavLink href="/dashboard" onClick={() => setMobileOpen(false)}>
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Dashboard owner
                  </MobileNavLink>
                )}
                {isStaff && (
                  <MobileNavLink href="/dashboard/kasir" onClick={() => setMobileOpen(false)}>
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Kasir lapangan
                  </MobileNavLink>
                )}
                <button
                  type="button"
                  onClick={() => { handleLogout(); setMobileOpen(false); }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" /> Keluar akun
                </button>
              </>
            ) : (
              <>
                <hr className="my-2 border-slate-200" />
                <MobileNavLink href="/login" onClick={() => setMobileOpen(false)}>
                  <LogIn className="h-4 w-4" aria-hidden="true" /> Masuk akun
                </MobileNavLink>
                <Link
                  href="/booking"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-accent-emerald px-5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Booking sekarang
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${
        active
          ? "bg-slate-100 text-accent-primary"
          : "text-slate-700 hover:bg-slate-50 hover:text-accent-primary"
      }`}
    >
      {children}
    </Link>
  );
}

function MobileNavLink({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
    >
      {children}
    </Link>
  );
}
