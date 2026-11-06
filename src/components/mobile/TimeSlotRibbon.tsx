"use client";

import { Clock } from "lucide-react";

export type RibbonSlot = {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
};

type Props = {
  slots: RibbonSlot[];
  selectedStart?: string | null;
  onPick?: (slot: RibbonSlot) => void;
  max?: number;
};

export default function TimeSlotRibbon({ slots, selectedStart, onPick, max = 8 }: Props) {
  const visible = slots.slice(0, max);
  if (visible.length === 0) return null;
  return (
    <div
      role="listbox"
      aria-label="Slot tersedia hari ini"
      className="flex snap-x gap-2 overflow-x-auto pb-1"
    >
      {visible.map((s) => {
        const active = selectedStart === s.startTime;
        const disabled = !s.isAvailable;
        return (
          <button
            key={`${s.startTime}-${s.endTime}`}
            type="button"
            role="option"
            aria-selected={active}
            disabled={disabled || !onPick}
            onClick={() => onPick?.(s)}
            className={`flex min-h-[44px] min-w-[92px] snap-start flex-col items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              disabled
                ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                : active
                  ? "border-accent-primary bg-accent-primary text-white shadow"
                  : "cursor-pointer border-slate-200 bg-white text-accent-primary hover:border-accent-emerald hover:bg-slate-50"
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden={true} />
              {s.startTime.slice(0, 5)}
            </span>
            <span className="font-normal opacity-80">{s.isAvailable ? "Tersedia" : "Penuh"}</span>
          </button>
        );
      })}
    </div>
  );
}
