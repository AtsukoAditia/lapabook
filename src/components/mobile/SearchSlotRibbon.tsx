"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TimeSlotRibbon, { type RibbonSlot } from "./TimeSlotRibbon";

type Props = {
  courtId: string;
  sportSlug: string;
};

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function SearchSlotRibbon({ courtId, sportSlug }: Props) {
  const router = useRouter();
  const [slots, setSlots] = useState<RibbonSlot[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/availability?courtId=${courtId}&date=${todayISO()}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const list = Array.isArray(d.data) ? d.data : [];
        setSlots(
          list.slice(0, 8).map((s: RibbonSlot) => ({
            startTime: s.startTime,
            endTime: s.endTime,
            isAvailable: !!s.isAvailable,
          })),
        );
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [courtId]);

  if (!loaded || slots.length === 0) return null;
  return (
    <div className="mt-3" onClick={(e) => e.preventDefault()}>
      <p className="mb-1.5 text-[11px] font-semibold text-slate-500">Hari ini</p>
      <TimeSlotRibbon
        slots={slots}
        onPick={(s) => router.push(`/cari/${sportSlug}/${courtId}`)}
      />
    </div>
  );
}
