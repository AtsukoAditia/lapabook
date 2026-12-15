import Link from "next/link";
import { Zap, ShieldCheck, Check, ArrowRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-950 pb-24 pt-16 text-slate-200 md:pb-12">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/60 p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Siap main hari ini?
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              Jadwal lapangan Lapabook siap dipesan kapan saja
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              Pilih olahraga, tentukan jam main, dan kunci slot Anda dalam hitungan detik.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/booking"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-400"
            >
              Booking Sekarang
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/register"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-5 text-sm font-semibold text-white transition-all duration-200 hover:border-emerald-400 hover:text-emerald-300"
            >
              Daftarkan Venue
            </Link>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30">
                <Zap className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              </div>
              <span className="text-lg font-black text-white">Lapabook</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Platform booking lapangan olahraga Indonesia. Cek jadwal real-time, bayar DP 50% atau lunas, dan langsung main.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> Pembayaran Aman
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> Venue Terverifikasi
              </span>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white">Jelajahi</h3>
            <ul className="space-y-1 text-sm text-slate-400">
              <li><Link href="/cari" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Cari Lapangan</Link></li>
              <li><Link href="/mabar" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Main Bareng (Mabar)</Link></li>
              <li><Link href="/tentang" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Tentang Lapabook</Link></li>
              <li><Link href="/kontak" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Kontak Kami</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white">Bantuan</h3>
            <ul className="space-y-1 text-sm text-slate-400">
              <li><Link href="/syarat" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Syarat & Ketentuan</Link></li>
              <li><Link href="/kebijakan" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Kebijakan Privasi</Link></li>
              <li><Link href="/support" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Pusat Bantuan</Link></li>
              <li><span className="inline-flex min-h-[44px] items-center text-slate-400 md:min-h-[34px]">Layanan 08:00 - 22:00 WIB</span></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-white">Mitra Lapangan</h3>
            <ul className="space-y-1 text-sm text-slate-400">
              <li><Link href="/dashboard/register" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Daftar Pemilik Venue</Link></li>
              <li><Link href="/dashboard/login" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Masuk Dashboard & Kasir</Link></li>
              <li><Link href="/login" className="inline-flex min-h-[44px] items-center transition-colors hover:text-emerald-300 md:min-h-[34px]">Masuk Akun Pemain</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <span>© 2026 Lapabook. Seluruh hak cipta dilindungi.</span>
          <span>Booking Lapangan Olahraga Indonesia</span>
        </div>
      </div>
    </footer>
  );
}
