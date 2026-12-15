import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ADMIN_TOKEN_NAME,
  OWNER_TOKEN_NAME,
  CUSTOMER_TOKEN_NAME,
  verifyToken,
} from "@/lib/auth/jwt";

const ADMIN_ROUTES = ["/admin"];
const ADMIN_API_ROUTES = ["/api/admin"];
const OWNER_ROUTES = ["/dashboard"];
const OWNER_API_ROUTES = ["/api/owner"];
const CUSTOMER_ROUTES = ["/profile"];
const CUSTOMER_API_ROUTES = ["/api/customer"];

const ADMIN_ROLES = new Set(["admin", "super_admin", "staff", "ops_admin", "superadmin"]);
const OWNER_ROLES = new Set(["owner", "venue_staff"]);

const STAFF_OWNER_BLOCKED_PAGES = [
  "/dashboard/payouts",
  "/dashboard/analytics",
  "/dashboard/settings",
  "/dashboard/staff",
  "/dashboard/venues",
  "/dashboard/iklan",
  "/dashboard/turnamen",
];

const STAFF_OWNER_BLOCKED_APIS = [
  "/api/owner/payouts",
  "/api/owner/analytics",
  "/api/owner/staff",
  "/api/owner/stats",
  "/api/owner/pricing",
  "/api/owner/venues/rain-config",
];

// staff TIDAK boleh mutasi route ini — hanya admin/ops_admin/superadmin
const STAFF_BLOCKED_MUTATIONS = [
  "/api/admin/payments",
  "/api/admin/venues",
  "/api/admin/pricing",
  "/api/admin/bookings",
  "/api/admin/owners",
  "/api/admin/commission",
  "/api/admin/reviews",
  "/api/admin/settings",
  "/api/admin/cms",
  "/api/admin/seo",
];

// ops_admin tidak boleh mutasi komisi, pengaturan global, CMS, SEO
const OPS_ADMIN_BLOCKED_MUTATIONS = [
  "/api/admin/commission",
  "/api/admin/settings",
  "/api/admin/cms",
  "/api/admin/seo",
];

const MUTATION_METHODS = ["POST", "PATCH", "PUT", "DELETE"];

function matchRoute(pathname: string, routes: string[]): boolean {
  return routes.some((r) => pathname === r || pathname.startsWith(r + "/"));
}

async function getSessionRole(token: string | undefined) {
  if (!token) return null;
  const s = await verifyToken(token);
  return s?.role ?? null;
}

async function hasRole(token: string | undefined, role: string): Promise<boolean> {
  const sessionRole = await getSessionRole(token);
  if (!sessionRole) return false;
  if (role === "admin") return ADMIN_ROLES.has(sessionRole);
  if (role === "owner") return OWNER_ROLES.has(sessionRole);
  return sessionRole === role;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adminSecret = process.env.ADMIN_SECRET_PATH;
  if (!adminSecret && process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_SECRET_PATH missing");
  }
  // dev-only fallback — jelas bukan production secret
  const effectiveSecret = adminSecret || "dev-only-do-not-deploy";
  const isSecretPath = pathname === `/${effectiveSecret}` || pathname.startsWith(`/${effectiveSecret}/`);
  if (isSecretPath) {
    const token = request.cookies.get(ADMIN_TOKEN_NAME)?.value;
    if (!(await hasRole(token, "admin"))) {
      // Not authenticated — redirect to admin login with secret path as redirect
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    // Authenticated — rewrite to /admin and add noindex
    const subPath = pathname.replace(new RegExp(`^/${effectiveSecret}`), "") || "/";
    const rewritten = request.nextUrl.clone();
    rewritten.pathname = `/admin${subPath}`;
    const res = NextResponse.rewrite(rewritten);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  // Admin routes - require admin token
  if (matchRoute(pathname, ADMIN_ROUTES)) {
    if (pathname === "/admin/login") {
      const res = NextResponse.next();
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }
    const token = request.cookies.get(ADMIN_TOKEN_NAME)?.value;
    if (!(await hasRole(token, "admin"))) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  // Admin API - require admin token
  if (matchRoute(pathname, ADMIN_API_ROUTES)) {
    const token = request.cookies.get(ADMIN_TOKEN_NAME)?.value;
    if (!(await hasRole(token, "admin"))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // staff: read-only di route sensitif — mutasi = 403
    if (MUTATION_METHODS.includes(request.method)) {
      const role = await getSessionRole(token);
      if (role === "staff" && matchRoute(pathname, STAFF_BLOCKED_MUTATIONS)) {
        return NextResponse.json(
          { error: "Staff tidak berhak melakukan mutasi pada resource ini" },
          { status: 403 },
        );
      }
      if (role === "ops_admin" && matchRoute(pathname, OPS_ADMIN_BLOCKED_MUTATIONS)) {
        return NextResponse.json(
          { error: "Hanya superadmin yang berhak melakukan mutasi pada resource ini" },
          { status: 403 },
        );
      }
    }
    return NextResponse.next();
  }

  // Owner & venue_staff dashboard
  if (matchRoute(pathname, OWNER_ROUTES)) {
    if (pathname === "/dashboard/login" || pathname === "/dashboard/register") {
      return NextResponse.next();
    }
    const token = request.cookies.get(OWNER_TOKEN_NAME)?.value;
    const role = await getSessionRole(token);
    if (!role || !OWNER_ROLES.has(role)) {
      return NextResponse.redirect(new URL("/dashboard/login", request.url));
    }
    if (role === "venue_staff" && (pathname === "/dashboard" || matchRoute(pathname, STAFF_OWNER_BLOCKED_PAGES))) {
      return NextResponse.redirect(new URL("/dashboard/kasir", request.url));
    }
    return NextResponse.next();
  }

  // Owner & venue_staff API
  if (matchRoute(pathname, OWNER_API_ROUTES)) {
    const token = request.cookies.get(OWNER_TOKEN_NAME)?.value;
    const role = await getSessionRole(token);
    if (!role || !OWNER_ROLES.has(role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (role === "venue_staff") {
      const blockedByRoute = matchRoute(pathname, STAFF_OWNER_BLOCKED_APIS);
      const blockedMutation =
        MUTATION_METHODS.includes(request.method) &&
        (matchRoute(pathname, ["/api/owner/venues", "/api/owner/courts"]));
      if (blockedByRoute || blockedMutation) {
        return NextResponse.json({ error: "Akses kasir tidak diizinkan pada resource ini" }, { status: 403 });
      }
    }
    return NextResponse.next();
  }

  // Customer routes
  if (matchRoute(pathname, CUSTOMER_ROUTES)) {
    const token = request.cookies.get(CUSTOMER_TOKEN_NAME)?.value;
    if (!(await hasRole(token, "customer"))) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  if (matchRoute(pathname, CUSTOMER_API_ROUTES)) {
    const token = request.cookies.get(CUSTOMER_TOKEN_NAME)?.value;
    if (!(await hasRole(token, "customer"))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/dashboard/:path*",
    "/api/owner/:path*",
    "/profile/:path*",
    "/api/customer/:path*",
    // Secret admin path (24-char hex)
    "/([0-9a-f]{24})",
    "/([0-9a-f]{24})/:path*",
  ],
};
