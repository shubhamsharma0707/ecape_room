import { EVENT_DATES, SLOT, TZ_OFFSET, type EventDate } from "./config";

export interface SlotDefinition {
  slotIndex: number;
  startHour24: number;
  startTime24: string;
  endTime24: string;
  label: string;
  resetUntilLabel: string;
}

function format12Hour(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, "0")} ${period}`;
}

function format24Hour(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  return `${String(hours24).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function getSlotDefinition(slotIndex: number): SlotDefinition {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= SLOT.count) {
    throw new RangeError(`Invalid slotIndex: ${slotIndex}`);
  }
  const slotStepMin = SLOT.durationMin + SLOT.bufferMin;
  const startTotalMin = SLOT.firstStartHour * 60 + slotIndex * slotStepMin;
  const endTotalMin = startTotalMin + SLOT.durationMin;
  const resetTotalMin = startTotalMin + slotStepMin;

  return {
    slotIndex,
    startHour24: Math.floor(startTotalMin / 60),
    startTime24: format24Hour(startTotalMin),
    endTime24: format24Hour(endTotalMin),
    label: `${format12Hour(startTotalMin)} – ${format12Hour(endTotalMin)}`,
    resetUntilLabel: format12Hour(resetTotalMin),
  };
}

export const ALL_SLOTS: readonly SlotDefinition[] = Array.from(
  { length: SLOT.count },
  (_, idx) => getSlotDefinition(idx),
);

/**
 * Returns the exact UTC instant for a slot's start time in Asia/Kolkata (+05:30).
 * Never relies on local system timezone or `new Date("YYYY-MM-DD")`.
 */
export function getSlotStartInstant(date: EventDate, slotIndex: number): Date {
  const def = getSlotDefinition(slotIndex);
  const hh = String(def.startHour24).padStart(2, "0");
  const mm = String((SLOT.firstStartHour * 60 + slotIndex * (SLOT.durationMin + SLOT.bufferMin)) % 60).padStart(2, "0");
  return new Date(`${date}T${hh}:${mm}:00${TZ_OFFSET}`);
}

export function getSlotCloseInstant(date: EventDate, slotIndex: number): Date {
  const start = getSlotStartInstant(date, slotIndex);
  return new Date(start.getTime() - SLOT.closeMinutesBeforeStart * 60_000);
}

export function getServerNow(): Date {
  const override = process.env.TEST_SERVER_NOW;
  if (override) {
    const parsed = new Date(override);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date();
}

export function isSlotPast(date: EventDate, slotIndex: number, now: Date = getServerNow()): boolean {
  const closeAt = getSlotCloseInstant(date, slotIndex);
  return now.getTime() >= closeAt.getTime();
}

export function getDefaultEventDate(now: Date = new Date()): EventDate {
  for (const date of EVENT_DATES) {
    if (!isSlotPast(date, SLOT.count - 1, now)) {
      return date;
    }
  }
  return EVENT_DATES[0];
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatEventDateShort(date: EventDate): string {
  const [, monthStr, dayStr] = date.split("-");
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  return `${day} ${SHORT_MONTHS[monthIdx] ?? monthStr}`;
}

export function formatEventDateFull(date: EventDate): string {
  const [year, monthStr, dayStr] = date.split("-");
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  return `${day} ${SHORT_MONTHS[monthIdx] ?? monthStr} ${year}`;
}
