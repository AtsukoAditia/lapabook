import { NextRequest, NextResponse } from "next/server";
import { OWNER_TOKEN_NAME, createToken } from "@/lib/auth/jwt";
import { authenticateOwner, authenticateStaff, OwnerStatusError } from "@/lib/auth/service";
import { getClientIP, isLoginBlocked, recordLoginFail, resetLoginFail } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIP(request);
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email dan password wajib diisi" }, { status: 400 });
    }

    const failKey = `${ip}:${String(email).toLowerCase()}`;
    const blocked = await isLoginBlocked(failKey);
    if (blocked) {
      const menit = Math.ceil(blocked.retryAfter / 60);
      return NextResponse.json({ error: `Terlalu banyak percobaan login. Coba lagi dalam ${menit} menit.` }, { status: 429 });
    }

    // Coba owner dulu (propagate OwnerStatusError agar status pending/suspended jelas)
    let ownerResult: Awaited<ReturnType<typeof authenticateOwner>> = null;
    try {
      ownerResult = await authenticateOwner(email, password);
    } catch (err) {
      if (err instanceof OwnerStatusError) {
        return NextResponse.json({ error: err.message, status: err.status }, { status: 403 });
      }
      throw err;
    }

    if (ownerResult) {
      await resetLoginFail(failKey);
      const token = await createToken({
        userId: ownerResult.admin.id,
        role: "owner",
        name: ownerResult.admin.name,
        email: ownerResult.admin.email,
        ownerId: ownerResult.ownerId,
      });
      const response = NextResponse.json({
        success: true,
        user: { id: ownerResult.admin.id, name: ownerResult.admin.name, email: ownerResult.admin.email, role: "owner", ownerId: ownerResult.ownerId },
      });
      response.cookies.set(OWNER_TOKEN_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 24 * 60 * 60 });
      return response;
    }

    const staff = await authenticateStaff(email, password).catch(() => null);
    if (staff) {
      await resetLoginFail(failKey);
      const token = await createToken({
        userId: staff.id,
        role: "venue_staff",
        name: staff.name,
        email: staff.email,
        ownerId: staff.ownerId,
        assignedVenueIds: staff.assignedVenueIds,
      });
      const response = NextResponse.json({
        success: true,
        user: { id: staff.id, name: staff.name, email: staff.email, role: "venue_staff", ownerId: staff.ownerId, assignedVenueIds: staff.assignedVenueIds },
      });
      response.cookies.set(OWNER_TOKEN_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 24 * 60 * 60 });
      return response;
    }

    await recordLoginFail(failKey);
    return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
