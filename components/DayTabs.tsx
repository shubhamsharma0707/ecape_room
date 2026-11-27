"use client";

import { EVENT_DATES, type EventDate } from "@/lib/config";
import { formatEventDateShort } from "@/lib/time";

export function DayTabs({
  selectedDate,
  onSelectDate,
  theme,
}: {
  selectedDate: EventDate;
  onSelectDate: (date: EventDate) => void;
  theme: "mafia" | "prison";
}) {
  return (
    <div
      role="tablist"
      aria-label="Event date"
      className="grid grid-cols-2 gap-3"
    >
      {EVENT_DATES.map((date) => {
        const active = date === selectedDate;
        const label = formatEventDateShort(date);

        if (theme === "mafia") {
          return (
            <button
              key={date}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectDate(date)}
              className={`min-h-[48px] rounded-md px-4 py-2.5 text-sm font-bold uppercase tracking-wider transition-all sm:text-base ${
                active
                  ? "bg-[var(--blood)] text-[#FFF7EA] shadow-[0_0_18px_rgba(229,22,14,0.45)] ring-1 ring-[var(--amber)]/60"
                  : "bg-[var(--bg-elevated)] text-[var(--parchment)] border border-[var(--maroon)]/60 hover:border-[var(--amber)]/70"
              }`}
              style={{ fontFamily: "var(--font-label)" }}
            >
              {label}
            </button>
          );
        }

        return (
          <button
            key={date}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectDate(date)}
            className={`min-h-[48px] rounded-sm px-4 py-2.5 text-sm font-bold uppercase tracking-widest transition-all sm:text-base ${
              active
                ? "bg-[var(--cream)] text-[var(--night)] shadow-[0_0_16px_rgba(234,216,176,0.28)]"
                : "bg-[var(--bg-elevated)] text-[var(--cream)] border border-[var(--gold)]/50 hover:border-[var(--gold-bright)]"
            }`}
            style={{ fontFamily: "var(--font-label)" }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
