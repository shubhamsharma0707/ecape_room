"use client";

import { Lock, Clock, Users, CheckCircle2 } from "lucide-react";
import type { PublicSlotState } from "@/lib/slots";
import { getSlotDefinition } from "@/lib/time";

const TILT_CLASSES = [
  "sm:-rotate-[1.1deg]",
  "sm:rotate-[0.9deg]",
  "sm:-rotate-[0.6deg]",
  "sm:rotate-[1.2deg]",
  "sm:-rotate-[0.9deg]",
  "sm:rotate-[0.7deg]",
];

export function SlotCard({
  slot,
  theme,
  onSelect,
}: {
  slot: PublicSlotState;
  theme: "mafia" | "prison";
  onSelect: (slot: PublicSlotState) => void;
}) {
  const game = theme === "mafia" ? "mafia" : "prison_escape";
  const def = getSlotDefinition(game, slot.date, slot.slotIndex);
  const clickable = slot.status === "available" || slot.status === "open";

  const statusText = (() => {
    switch (slot.status) {
      case "available":
        return "Available";
      case "open":
        return `Open: ${slot.filled}/${slot.max} joined`;
      case "booked":
        return "Booked";
      case "full":
        return "Full";
      case "closed":
        return "Closed";
    }
  })();

  const ariaLabel = clickable
    ? `${def.label}, ${statusText}, ${slot.filled} of ${slot.max} players registered, select to book`
    : `${def.label}, ${statusText}, ${slot.filled} of ${slot.max} players registered`;

  const occupancyText = `${slot.filled}/${slot.max} players registered`;

  if (theme === "mafia") {
    const stamp = (() => {
      switch (slot.status) {
        case "available":
          return { text: "OPEN SLOT", cls: "border-[#B3120B] text-[#9E0E08] bg-[#E5160E]/10" };
        case "open":
          return { text: "JOIN", cls: "border-[#9A5B00] text-[#7B4600] bg-[#FFB45A]/25" };
        case "booked":
          return { text: "TAKEN", cls: "border-[#5D4942] text-[#4B3831] bg-[#2A1410]/10 -rotate-6" };
        case "full":
          return { text: "FULL", cls: "border-[#5D4942] text-[#4B3831] bg-[#2A1410]/10 -rotate-6" };
        case "closed":
          return { text: "CLOSED", cls: "border-[#635952] text-[#504741] bg-black/10" };
      }
    })();

    const tilt = TILT_CLASSES[slot.slotIndex % TILT_CLASSES.length];

    return (
      <button
        type="button"
        disabled={!clickable}
        onClick={() => clickable && onSelect(slot)}
        aria-label={ariaLabel}
        className={`group relative flex min-h-[138px] w-full flex-col justify-between rounded-sm p-3.5 text-left transition-all motion-reduce:transform-none ${tilt} ${
          clickable
            ? "parchment-card cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.55)] hover:shadow-[0_0_24px_rgba(255,180,90,0.38)] hover:-translate-y-0.5 active:translate-y-0"
            : slot.status === "closed"
              ? "bg-[#302825] text-[#C6BDB5] opacity-70 cursor-not-allowed border border-white/10"
              : "parchment-card opacity-55 cursor-not-allowed"
        }`}
      >
        {/* Masking tape corner */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 right-4 h-4 w-10 rotate-6 bg-[#D9BA82]/85 shadow-sm"
        />

        <div className="flex items-start justify-between gap-2">
          <span
            className={`text-xs font-bold uppercase tracking-wide ${
              slot.status === "closed" ? "text-[#C6BDB5]" : "text-[var(--maroon)]"
            }`}
            style={{ fontFamily: "var(--font-label)" }}
          >
            Slot {slot.slotIndex + 1}
          </span>
          <span
            className={`inline-block rounded-xs border-2 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${stamp.cls}`}
            style={{ fontFamily: "var(--font-label)" }}
          >
            {stamp.text}
          </span>
        </div>

        <div className="my-2">
          <p
            className={`text-sm font-extrabold leading-snug sm:text-base ${
              slot.status === "closed" ? "text-[#EFEAE4]" : "text-[var(--ink)]"
            }`}
          >
            {def.label}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <div
            className={`flex items-center gap-1.5 text-xs font-semibold ${
              slot.status === "closed" ? "text-[#CFC7BF]" : "text-[var(--ink)]"
            }`}
          >
            {slot.status === "available" && <CheckCircle2 className="h-3.5 w-3.5 text-[#9E0E08]" aria-hidden="true" />}
            {slot.status === "open" && <Users className="h-3.5 w-3.5 text-[#7B4600]" aria-hidden="true" />}
            {(slot.status === "booked" || slot.status === "full") && (
              <Lock className="h-3.5 w-3.5 text-[#4B3831]" aria-hidden="true" />
            )}
            {slot.status === "closed" && <Clock className="h-3.5 w-3.5 text-[#CFC7BF]" aria-hidden="true" />}
            <span>{statusText}</span>
          </div>

          <p className="text-[11px] font-medium opacity-80">
            {occupancyText}
            {slot.filled < slot.max && slot.status !== "booked" && slot.status !== "closed" && (
              <span> · {slot.max - slot.filled} seat{slot.max - slot.filled === 1 ? "" : "s"} left</span>
            )}
          </p>

          {slot.status === "open" && (
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: slot.max }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2 w-2 rounded-full border border-[#5D3300] ${
                    idx < slot.filled ? "bg-[var(--blood)]" : "bg-transparent"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </button>
    );
  }

  // PRISON ESCAPE cell door card
  const plate = (() => {
    switch (slot.status) {
      case "available":
        return { text: "AVAILABLE", cls: "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold-bright)]" };
      case "open":
        return { text: "JOIN", cls: "border-[var(--cream)] bg-[var(--cream)] text-[var(--night)]" };
      case "booked":
      case "full":
        return { text: "LOCKED", cls: "border-white/25 bg-black/60 text-[#C4BEB3]" };
      case "closed":
        return { text: "CLOSED", cls: "border-white/15 bg-black/50 text-[#9D978C]" };
    }
  })();

  const lockedOverlay = slot.status === "booked" || slot.status === "full";

  return (
    <button
      type="button"
      disabled={!clickable}
      onClick={() => clickable && onSelect(slot)}
      aria-label={ariaLabel}
      className={`group relative flex min-h-[138px] w-full flex-col justify-between rounded-sm border p-3.5 text-left transition-all ${
        clickable
          ? "prison-sweep prison-cell-bars cursor-pointer border-[var(--gold)]/60 bg-[var(--bg-elevated)] hover:border-[var(--gold-bright)] hover:shadow-[0_0_20px_rgba(201,162,75,0.25)]"
          : slot.status === "closed"
            ? "border-white/10 bg-[#151515] opacity-60 cursor-not-allowed"
            : "border-white/15 bg-[#161616] opacity-75 cursor-not-allowed"
      }`}
    >
      {lockedOverlay && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(0,0,0,0.8) 0px, rgba(0,0,0,0.8) 6px, transparent 6px, transparent 22px)",
          }}
        />
      )}

      <div className="relative z-10 flex items-start justify-between gap-2">
        <span
          className="text-xs font-semibold uppercase tracking-widest text-[var(--gold)]"
          style={{ fontFamily: "var(--font-label)" }}
        >
          Cell 0{slot.slotIndex + 1}
        </span>
        <span
          className={`inline-block rounded-xs border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${plate.cls}`}
          style={{ fontFamily: "var(--font-label)" }}
        >
          {plate.text}
        </span>
      </div>

      <div className="relative z-10 my-2">
        <p className="text-sm font-bold leading-snug text-[var(--cream)] sm:text-base">
          {def.label}
        </p>
      </div>

      <div className="relative z-10 flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#D6CEBF]">
          {slot.status === "available" && <CheckCircle2 className="h-3.5 w-3.5 text-[var(--gold-bright)]" aria-hidden="true" />}
          {slot.status === "open" && <Users className="h-3.5 w-3.5 text-[var(--cream)]" aria-hidden="true" />}
          {lockedOverlay && <Lock className="h-3.5 w-3.5 text-[#C4BEB3]" aria-hidden="true" />}
          {slot.status === "closed" && <Clock className="h-3.5 w-3.5 text-[#9D978C]" aria-hidden="true" />}
          <span>{statusText}</span>
        </div>

        <p className="text-[11px] font-medium text-[#D6CEBF]/80">
          {occupancyText}
          {slot.filled < slot.max && slot.status !== "booked" && slot.status !== "closed" && (
            <span> · {slot.max - slot.filled} seat{slot.max - slot.filled === 1 ? "" : "s"} left</span>
          )}
        </p>

        {slot.status === "open" && (
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: slot.max }, (_, idx) => (
              <span
                key={idx}
                className={`h-2.5 w-2.5 rounded-xs border border-[var(--gold)] ${
                  idx < slot.filled ? "bg-[var(--cream)]" : "bg-transparent"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </button>
  );
}
