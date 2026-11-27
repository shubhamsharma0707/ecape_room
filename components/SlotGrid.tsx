"use client";

import type { PublicSlotState } from "@/lib/slots";
import { SlotCard } from "./SlotCard";

export function SlotGrid({
  slots,
  loading,
  theme,
  onSelectSlot,
}: {
  slots: PublicSlotState[];
  loading: boolean;
  theme: "mafia" | "prison";
  onSelectSlot: (slot: PublicSlotState) => void;
}) {
  if (loading) {
    return (
      <div
        className="grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-4"
        aria-label="Loading slots"
      >
        {Array.from({ length: 6 }, (_, idx) => (
          <div
            key={idx}
            className={`min-h-[138px] animate-pulse rounded-sm border p-3.5 ${
              theme === "mafia"
                ? "border-[var(--maroon)]/40 bg-[#1B0D0F]"
                : "border-[var(--gold)]/20 bg-[#1B1B1B]"
            }`}
          >
            <div className="flex justify-between">
              <div className="h-3 w-12 rounded bg-white/10" />
              <div className="h-5 w-16 rounded bg-white/10" />
            </div>
            <div className="mt-5 h-5 w-4/5 rounded bg-white/10" />
            <div className="mt-6 h-3 w-1/2 rounded bg-white/10" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-4">
      {slots.map((slot) => (
        <SlotCard
          key={`${slot.date}-${slot.slotIndex}`}
          slot={slot}
          theme={theme}
          onSelect={onSelectSlot}
        />
      ))}
    </div>
  );
}
