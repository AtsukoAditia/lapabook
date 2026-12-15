import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken, CUSTOMER_TOKEN_NAME } from "@/lib/auth/jwt";
import { Pool } from "pg";

const globalForPg = globalThis as unknown as { __pgPool?: Pool };
const pool = globalForPg.__pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (!globalForPg.__pgPool) globalForPg.__pgPool = pool;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_TOKEN_NAME)?.value;
  const session = token ? await verifyToken(token) : null;
  if (!session || session.role !== "customer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const bookingId = body?.bookingId;
  const parsedAmount = Math.round(Number(body?.amount));

  if (!bookingId || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return NextResponse.json({ error: "Data pembayaran tidak valid" }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Verifikasi keanggotaan dompet tim (anti-IDOR)
    const member = await client.query(
      "SELECT role FROM team_wallet_members WHERE wallet_id = $1 AND customer_id = $2",
      [id, session.userId],
    );
    if (member.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Anda bukan anggota dompet tim ini" }, { status: 403 });
    }

    // Lock wallet row untuk cegah race balance negatif
    const wallet = await client.query("SELECT balance FROM team_wallets WHERE id = $1 FOR UPDATE", [id]);
    if (wallet.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Dompet tidak ditemukan" }, { status: 404 });
    }
    if (parseFloat(wallet.rows[0].balance) < parsedAmount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Saldo tidak cukup" }, { status: 400 });
    }

    // Lock booking & verifikasi tagihan
    const bookingRes = await client.query(
      "SELECT id, total_price, paid_amount, payment_status, booking_status FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId],
    );
    if (bookingRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Booking tidak ditemukan" }, { status: 404 });
    }
    const bk = bookingRes.rows[0];
    if (bk.payment_status === "paid") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Booking sudah lunas" }, { status: 409 });
    }

    const txId = crypto.randomUUID();
    await client.query(
      `INSERT INTO team_wallet_transactions (id, wallet_id, type, amount, description, reference_id, customer_id)
       VALUES ($1,$2,'booking_payment',$3,'Pembayaran booking',$4,$5)`,
      [txId, id, parsedAmount, bookingId, session.userId],
    );

    await client.query(
      "UPDATE team_wallets SET balance = balance - $1, total_spent = total_spent + $1, updated_at = NOW() WHERE id = $2",
      [parsedAmount, id],
    );

    const newPaid = Math.min(Number(bk.total_price), Number(bk.paid_amount ?? 0) + parsedAmount);
    const nextPaymentStatus = newPaid >= Number(bk.total_price) ? "paid" : "dp_paid";
    await client.query(
      `UPDATE bookings SET paid_amount = $1, payment_status = $2, booking_status = 'confirmed', payment_verified_at = NOW(), updated_at = NOW() WHERE id = $3`,
      [newPaid, nextPaymentStatus, bookingId],
    );

    await client.query("COMMIT");
    return NextResponse.json({ success: true, data: { transactionId: txId, paymentStatus: nextPaymentStatus, paidAmount: newPaid } });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Wallet pay error:", error);
    return NextResponse.json({ error: "Gagal bayar dari wallet" }, { status: 500 });
  } finally {
    client.release();
  }
}
