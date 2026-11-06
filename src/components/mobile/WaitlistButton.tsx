"use client";

import { useState } from "react";
import { BellPlus, Check } from "lucide-react";

type Props = {
  courtId: string;
  date: string;
  startTime: string;
  endTime: string;
  disabled?: boolean;
};

export default function WaitlistButton({ courtId, date, startTime, endTime, disabled }: Props) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "snatched">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleJoin() {
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtId, date, startTime, endTime }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? "Gagal join waitlist");
      setState(d.snatched ? "snatched" : "done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal join waitlist");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <p className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
        <Check className="h-4 w-4" aria-hidden={true} /> Masuk waitlist — kabari saat slot free
      </p>
    );
  }
  if (state === "snatched") {
    return (
      <p className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-accent-primary">
        <Check className="h-4 w-4" aria-hidden={true} /> Slot sudah free — lanjut booking sekarang
      </p>
    );
  }
  return (
    <div>
      <button
        type="button"
        onClick={handleJoin}
        disabled={disabled || state === "loading"}
        aria-label={`Join waitlist jam ${startTime}`}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
      >
        <BellPlus className="h-4 w-4" aria-hidden={true} />
        {state === "loading" ? "Memproses..." : "Waitlist 15 mnt"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
