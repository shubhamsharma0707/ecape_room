"use client";

import { CheckCircle2, Camera } from "lucide-react";
import type { PublicBookingConfirmation } from "@/lib/booking-response";
import { GAMES } from "@/lib/config";
import { formatEventDateFull } from "@/lib/time";

export function ConfirmationCard({
  booking,
  alreadyBooked,
  theme,
  onDone,
  onBookAnother,
}: {
  booking: PublicBookingConfirmation;
  alreadyBooked: boolean;
  theme: "mafia" | "prison";
  onDone: () => void;
  onBookAnother: () => void;
}) {
  const gameName = GAMES[booking.game].name;
  const dateLabel = formatEventDateFull(booking.date);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center text-center gap-2">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--success)]/50 bg-[var(--success)]/15"
        >
          <CheckCircle2 className="h-7 w-7 text-[var(--success)]" aria-hidden="true" />
        </div>
        <h3
          className={`text-xl font-bold ${
            theme === "mafia" ? "text-[var(--parchment)]" : "text-[var(--cream)]"
          }`}
        >
          {alreadyBooked ? "Booking Already Confirmed" : "Slot Confirmed!"}
        </h3>
        {alreadyBooked && (
          <p className="text-xs text-[var(--smoke)]">
            You already had a booking for this slot. Here are your saved details.
          </p>
        )}
      </div>

      <div
        className={`rounded-md border p-4 text-center ${
          theme === "mafia"
            ? "border-[var(--amber)]/50 bg-[#0A0506]"
            : "border-[var(--gold)]/60 bg-[#0F0F0F]"
        }`}
      >
        <p className="text-xs uppercase tracking-widest text-[var(--smoke)]">
          Booking Code
        </p>
        <p
          className={`mt-1 font-mono text-3xl font-extrabold tracking-[0.22em] ${
            theme === "mafia" ? "text-[var(--amber)]" : "text-[var(--cream)]"
          }`}
        >
          {booking.code}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-md border border-white/10 bg-black/25 p-3.5 text-sm">
        <div>
          <dt className="text-xs text-[var(--smoke)]">Game</dt>
          <dd className="font-semibold text-white">{gameName}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--smoke)]">Venue</dt>
          <dd className="font-semibold text-white">{booking.venue}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--smoke)]">Date</dt>
          <dd className="font-semibold text-white">{dateLabel}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--smoke)]">Time</dt>
          <dd className="font-semibold text-white">{booking.slotLabel}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--smoke)]">Team</dt>
          <dd className="font-semibold text-white">{booking.teamName}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--smoke)]">Seats Filled</dt>
          <dd className="font-semibold text-white">
            {booking.filled} of {booking.max}
          </dd>
        </div>
      </dl>

      <div
        className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-xs font-medium ${
          theme === "mafia"
            ? "border-[var(--amber)]/35 bg-[var(--amber)]/10 text-[var(--parchment)]"
            : "border-[var(--gold)]/35 bg-[var(--gold)]/10 text-[var(--cream)]"
        }`}
      >
        <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Take a screenshot of this screen.</span>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onDone}
          className={`min-h-[46px] flex-1 rounded-md px-4 py-2.5 text-sm font-bold uppercase tracking-wider transition ${
            theme === "mafia"
              ? "bg-[var(--blood)] text-white hover:bg-[#c8120b]"
              : "bg-[var(--cream)] text-[var(--night)] hover:bg-[var(--gold-bright)]"
          }`}
        >
          Done
        </button>
        <button
          type="button"
          onClick={onBookAnother}
          className="min-h-[46px] flex-1 rounded-md border border-white/25 bg-transparent px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
        >
          Book another slot
        </button>
      </div>
    </div>
  );
}
