"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { GAMES, POLL_INTERVAL_MS, type EventDate, type GameKey } from "@/lib/config";
import type { PublicSlotState } from "@/lib/slots";
import { getDefaultEventDate } from "@/lib/time";
import { BookingDrawer } from "./BookingDrawer";
import { DayTabs } from "./DayTabs";
import { GameHero } from "./GameHero";
import { SiteFooter, SiteHeader } from "./Logos";
import { SlotGrid } from "./SlotGrid";
import { ThemeProvider } from "./ThemeProvider";

interface SlotsApiDay {
  date: EventDate;
  slots: PublicSlotState[];
}

export function GameBookingClient({ game }: { game: GameKey }) {
  const cfg = GAMES[game];
  const theme = cfg.theme;

  const [days, setDays] = useState<SlotsApiDay[] | null>(null);
  const [selectedDate, setSelectedDate] = useState<EventDate>(() => getDefaultEventDate(game));
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const [selectedSlotKey, setSelectedSlotKey] = useState<{
    date: EventDate;
    slotIndex: number;
  } | null>(null);
  const [statusChangedBanner, setStatusChangedBanner] = useState(false);
  const prevSlotSnapshotRef = useRef<string | null>(null);

  const fetchSlots = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    }
    try {
      const res = await fetch(`/api/slots?game=${game}`, { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to load slots");
      }
      const json = await res.json();
      if (!json.ok || !Array.isArray(json.days)) {
        throw new Error("Invalid slot response");
      }

      setDays(json.days);
      setFetchError(null);
      if (isInitial && json.serverTime) {
        setSelectedDate(getDefaultEventDate(game, new Date(json.serverTime)));
      }
    } catch {
      setFetchError("Could not load slot availability. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [game]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void fetchSlots(true), 0);

    const timer = window.setInterval(() => {
      void fetchSlots(false);
    }, POLL_INTERVAL_MS);

    function handleFocus() {
      void fetchSlots(false);
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        void fetchSlots(false);
      }
    }

    function handleOnline() {
      setIsOffline(false);
      void fetchSlots(false);
    }

    function handleOffline() {
      setIsOffline(true);
    }

    const networkStatusCheck = window.setTimeout(() => setIsOffline(!navigator.onLine), 0);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.clearTimeout(initialLoad);
      window.clearTimeout(networkStatusCheck);
      window.clearInterval(timer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [fetchSlots]);

  const currentDaySlots = useMemo(() => {
    if (!days) return [];
    return days.find((d) => d.date === selectedDate)?.slots ?? [];
  }, [days, selectedDate]);

  const activeSlot = useMemo(() => {
    if (!selectedSlotKey || !days) return null;
    const day = days.find((d) => d.date === selectedSlotKey.date);
    return day?.slots.find((s) => s.slotIndex === selectedSlotKey.slotIndex) ?? null;
  }, [days, selectedSlotKey]);

  // Detect if the open slot changed underneath the user while drawer is open
  useEffect(() => {
    if (!activeSlot) {
      prevSlotSnapshotRef.current = null;
      queueMicrotask(() => setStatusChangedBanner(false));
      return;
    }
    const snap = `${activeSlot.status}:${activeSlot.filled}`;
    if (prevSlotSnapshotRef.current && prevSlotSnapshotRef.current !== snap) {
      queueMicrotask(() => setStatusChangedBanner(true));
    }
    prevSlotSnapshotRef.current = snap;
  }, [activeSlot]);

  function handleSelectSlot(slot: PublicSlotState) {
    setStatusChangedBanner(false);
    prevSlotSnapshotRef.current = `${slot.status}:${slot.filled}`;
    setSelectedSlotKey({ date: slot.date, slotIndex: slot.slotIndex });
  }

  return (
    <ThemeProvider theme={theme}>
      <SiteHeader theme={theme} showBackHome />

      <main className="flex-1">
        <GameHero game={game} />

        <section className="mx-auto w-full max-w-4xl px-4 py-6">
          {isOffline && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2 rounded-md border border-[var(--amber)]/50 bg-[var(--amber)]/15 px-3 py-2.5 text-xs font-medium text-[#FFE6C2]"
            >
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>You appear to be offline. Slot availability will refresh when you reconnect.</span>
            </div>
          )}

          <div className="mb-4 flex items-center justify-between gap-2">
            <h2
              className={`text-lg font-bold uppercase tracking-wider sm:text-xl ${
                theme === "mafia" ? "text-[var(--parchment)]" : "text-[var(--cream)]"
              }`}
              style={{ fontFamily: "var(--font-label)" }}
            >
              Select a Day &amp; Slot
            </h2>
            <button
              type="button"
              onClick={() => void fetchSlots(false)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[var(--smoke)] hover:bg-white/5 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="mb-5">
            <DayTabs
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              theme={theme}
            />
          </div>

          {fetchError && !days ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-lg border border-[var(--danger)]/40 bg-black/30 p-6 text-center"
            >
              <p className="text-sm text-white">{fetchError}</p>
              <button
                type="button"
                onClick={() => void fetchSlots(true)}
                className="min-h-[44px] rounded-md bg-white/15 px-5 py-2 text-sm font-semibold text-white hover:bg-white/25"
              >
                Retry
              </button>
            </div>
          ) : (
            <SlotGrid
              slots={currentDaySlots}
              loading={loading}
              theme={theme}
              onSelectSlot={handleSelectSlot}
            />
          )}
        </section>
      </main>

      <SiteFooter theme={theme} />

      {activeSlot && (
        <BookingDrawer
          key={`${activeSlot.date}-${activeSlot.slotIndex}`}
          game={game}
          slot={activeSlot}
          theme={theme}
          statusChangedBanner={statusChangedBanner}
          onClose={() => setSelectedSlotKey(null)}
          onSlotStateChanged={() => void fetchSlots(false)}
        />
      )}
    </ThemeProvider>
  );
}
