"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";

export default function ConvertMabarButton({ bookingCode }: { bookingCode: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConvert() {
    if (!confirm("Convert booking ini jadi mabar publik? Slot kosong bisa diisi pemain lain.")) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingCode}/convert-mabar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maxPlayers: 10 }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? "Gagal convert");
      router.push(`/mabar/${d.data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal convert");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleConvert}
        disabled={loading}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-accent-primary bg-white px-4 py-2.5 text-sm font-bold text-accent-primary transition hover:bg-slate-100 disabled:opacity-60"
      >
        <Users className="h-4 w-4" aria-hidden={true} />
        {loading ? "Memproses..." : "Convert ke Mabar Publik"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
