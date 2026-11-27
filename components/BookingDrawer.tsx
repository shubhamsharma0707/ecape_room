"use client";

import { useEffect, useRef, useState } from "react";
import { X, Users, UserPlus, AlertTriangle } from "lucide-react";
import type { PublicBookingConfirmation } from "@/lib/booking-response";
import { GAMES, type GameKey } from "@/lib/config";
import type { PublicSlotState } from "@/lib/slots";
import { formatEventDateFull, getSlotDefinition } from "@/lib/time";
import { ConfirmationCard } from "./ConfirmationCard";
import { JoinForm } from "./JoinForm";
import { TeamForm } from "./TeamForm";

type DrawerView = "choose" | "team" | "join" | "confirmed";

export function BookingDrawer({
  game,
  slot,
  theme,
  statusChangedBanner,
  onClose,
  onSlotStateChanged,
}: {
  game: GameKey;
  slot: PublicSlotState;
  theme: "mafia" | "prison";
  statusChangedBanner: boolean;
  onClose: () => void;
  onSlotStateChanged: () => void;
}) {
  const [view, setView] = useState<DrawerView>("choose");
  const [confirmation, setConfirmation] = useState<{
    booking: PublicBookingConfirmation;
    alreadyBooked: boolean;
  } | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // A newly open team can no longer use the pre-formed-team path.
    if (slot.status === "open" && view === "team") {
      const timer = window.setTimeout(() => setView("choose"), 0);
      return () => window.clearTimeout(timer);
    }
  }, [slot.status, view]);

  useEffect(() => {
    if (!slot) return;
    closeBtnRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [slot, onClose]);

  const cfg = GAMES[game];
  const def = getSlotDefinition(game, slot.date, slot.slotIndex);
  const dateLabel = formatEventDateFull(slot.date);
  const isAvailable = slot.status === "available";
  const isOpen = slot.status === "open";
  const isUnavailable = !isAvailable && !isOpen && view !== "confirmed";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className={`relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border p-5 shadow-2xl sm:max-w-lg sm:rounded-xl ${
          theme === "mafia"
            ? "border-[var(--maroon)] bg-[var(--bg-elevated)] text-[var(--smoke)]"
            : "border-[var(--gold)]/50 bg-[#171717] text-[var(--smoke)]"
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-widest ${
                theme === "mafia" ? "text-[var(--amber)]" : "text-[var(--gold)]"
              }`}
              style={{ fontFamily: "var(--font-label)" }}
            >
              {cfg.name} • Venue {cfg.venue}
            </p>
            <h2
              id="drawer-title"
              className={`mt-1 font-bold ${
                theme === "mafia" ? "text-[var(--parchment)]" : "text-[var(--cream)]"
              }`}
            >
              <span className="block text-xs font-medium tracking-wide text-[var(--smoke)]">{dateLabel}</span>
              <span className="mt-0.5 block text-base sm:text-lg">{def.label}</span>
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close booking drawer"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {statusChangedBanner && view !== "confirmed" && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-md border border-[var(--amber)]/50 bg-[var(--amber)]/15 px-3 py-2 text-xs font-medium text-[#FFE6C2]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>This slot just changed. Available options have been updated.</span>
          </div>
        )}

        {view === "confirmed" && confirmation ? (
          <ConfirmationCard
            booking={confirmation.booking}
            alreadyBooked={confirmation.alreadyBooked}
            theme={theme}
            onDone={onClose}
            onBookAnother={onClose}
          />
        ) : isUnavailable ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <p className="text-sm font-semibold text-white">
              This slot is now <span className="uppercase">{slot.status}</span> and can no longer be booked.
            </p>
            <p className="text-sm text-[var(--smoke)]">
              {slot.filled} of {slot.max} players registered for this slot.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-md border border-white/25 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Back to slots
            </button>
          </div>
        ) : view === "choose" ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs uppercase tracking-wider text-[var(--smoke)]">
              Choose how you want to register
            </p>

            {isAvailable ? (
              <button
                type="button"
                onClick={() => setView("team")}
                className={`flex min-h-[64px] w-full items-center gap-3 rounded-lg border p-3.5 text-left transition ${
                  theme === "mafia"
                    ? "border-[var(--blood)]/70 bg-[var(--blood)]/15 hover:bg-[var(--blood)]/25"
                    : "border-[var(--gold)]/60 bg-[var(--gold)]/10 hover:bg-[var(--gold)]/20"
                }`}
              >
                <Users className="h-6 w-6 shrink-0 text-white" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-white sm:text-base">I have a team</p>
                  <p className="text-xs text-[var(--smoke)]">
                    Register {cfg.minPreformedTeamSize}–{cfg.maxTeamSize} players together and claim this slot.
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="flex min-h-[64px] w-full cursor-not-allowed items-center gap-3 rounded-lg border border-white/10 bg-black/30 p-3.5 text-left opacity-55"
              >
                <Users className="h-6 w-6 shrink-0 text-white/60" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-white/75 sm:text-base">I have a team</p>
                  <p className="text-xs text-[var(--smoke)]">
                    A team is already forming in this slot
                  </p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() => setView("join")}
              className={`flex min-h-[64px] w-full items-center gap-3 rounded-lg border p-3.5 text-left transition ${
                theme === "mafia"
                  ? "border-[var(--amber)]/60 bg-[var(--amber)]/10 hover:bg-[var(--amber)]/20"
                  : "border-[var(--cream)]/60 bg-[var(--cream)]/10 hover:bg-[var(--cream)]/20"
              }`}
            >
              <UserPlus className="h-6 w-6 shrink-0 text-white" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-white sm:text-base">
                  {isOpen
                    ? `Join this team (${slot.filled}/${slot.max} joined)`
                    : "I want to join a team"}
                </p>
                <p className="text-xs text-[var(--smoke)]">
                  {isOpen
                    ? `${slot.max - slot.filled} seat${slot.max - slot.filled === 1 ? "" : "s"} left — register solo and get matched.`
                    : "Start an open team for solo players."}
                </p>
              </div>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setView("choose")}
              className="self-start min-h-[44px] text-xs font-semibold text-white/80 underline-offset-2 hover:text-white hover:underline"
            >
              ← Change option
            </button>

            {view === "team" ? (
              <TeamForm
                game={game}
                date={slot.date}
                slotIndex={slot.slotIndex}
                theme={theme}
                onSlotStateChanged={onSlotStateChanged}
                onSuccess={(booking, alreadyBooked) => {
                  setConfirmation({ booking, alreadyBooked });
                  setView("confirmed");
                  onSlotStateChanged();
                }}
              />
            ) : (
              <JoinForm
                game={game}
                date={slot.date}
                slotIndex={slot.slotIndex}
                theme={theme}
                onSlotStateChanged={onSlotStateChanged}
                onSuccess={(booking, alreadyBooked) => {
                  setConfirmation({ booking, alreadyBooked });
                  setView("confirmed");
                  onSlotStateChanged();
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
