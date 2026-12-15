"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Users, ClipboardList, User } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Beranda", Icon: Home },
  { href: "/cari", label: "Cari", Icon: Search },
  { href: "/mabar", label: "Mabar", Icon: Users },
  { href: "/profile/bookings", label: "Booking", Icon: ClipboardList },
  { href: "/profile", label: "Profil", Icon: User },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  // Sembunyi di flow checkout/admin/dashboard (hindari nav ganda + CTA tabrakan).
  if (
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard")
  ) return null;
  return (
    <nav
      aria-label="Navigasi utama"
      className="actionbar fixed inset-x-0 bottom-0 z-40 w-full max-w-full overflow-hidden border-t border-slate-200 bg-white md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid w-full grid-cols-5">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[56px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-semibold transition ${
                active ? "text-accent-primary" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden={true} />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
