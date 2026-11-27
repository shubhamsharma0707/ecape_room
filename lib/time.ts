import {
  EVENT_DATES,
  GAMES,
  MAFIA_DURATION_MIN,
  MAFIA_SLOT_START_MINUTES,
  SLOT,
  SLOT_RESET_MIN,
  TZ_OFFSET,
  type EventDate,
  type GameKey,
} from "./config";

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

function getStartMinutes(game: GameKey, date: EventDate): readonly number[] {
  if (game === "mafia") {
    return MAFIA_SLOT_START_MINUTES[date as keyof typeof MAFIA_SLOT_START_MINUTES]
      ?? MAFIA_SLOT_START_MINUTES.default;
  }
  return Array.from({ length: SLOT.count }, (_, index) =>
    SLOT.firstStartHour * 60 + index * (SLOT.durationMin + SLOT.bufferMin),
  );
}

export function getSlotCount(game: GameKey, date: EventDate): number {
  return getStartMinutes(game, date).length;
}

export function getSlotDefinition(game: GameKey, date: EventDate, slotIndex: number): SlotDefinition;
/** Backwards-compatible Prison Escape definition for shared admin/legacy callers. */
export function getSlotDefinition(slotIndex: number): SlotDefinition;
export function getSlotDefinition(
  gameOrIndex: GameKey | number,
  dateArg?: EventDate,
  slotIndexArg?: number,
): SlotDefinition {
  const legacyCall = typeof gameOrIndex === "number";
  const game: GameKey = legacyCall ? "prison_escape" : gameOrIndex;
  const date = legacyCall ? EVENT_DATES[0] : dateArg!;
  const slotIndex = legacyCall ? gameOrIndex : slotIndexArg!;
  const starts = getStartMinutes(game, date);
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= starts.length) {
    throw new RangeError(`Invalid ${game} slotIndex ${slotIndex} for ${date}`);
  }
  const durationMin = game === "mafia" ? MAFIA_DURATION_MIN : SLOT.durationMin;
  const resetMin = game === "mafia" ? SLOT_RESET_MIN : SLOT.bufferMin;
  const startTotalMin = starts[slotIndex];
  const endTotalMin = startTotalMin + durationMin;
  const resetTotalMin = endTotalMin + resetMin;

  return {
    slotIndex,
    startHour24: Math.floor(startTotalMin / 60),
    startTime24: format24Hour(startTotalMin),
    endTime24: format24Hour(endTotalMin),
    label: `${format12Hour(startTotalMin)} – ${format12Hour(endTotalMin)}`,
    resetUntilLabel: format12Hour(resetTotalMin),
  };
}

/** Prison Escape's unchanged 6 hourly slots, retained for existing shared UI/tests. */
export const ALL_SLOTS: readonly SlotDefinition[] = Array.from(
  { length: SLOT.count },
  (_, idx) => getSlotDefinition(idx),
);

export function getSlotStartInstant(game: GameKey, date: EventDate, slotIndex: number): Date;
/** Backwards-compatible Prison Escape start instant. */
export function getSlotStartInstant(date: EventDate, slotIndex: number): Date;
export function getSlotStartInstant(
  gameOrDate: GameKey | EventDate,
  dateOrIndex: EventDate | number,
  slotIndexArg?: number,
): Date {
  const legacyCall = typeof dateOrIndex === "number";
  const game: GameKey = legacyCall ? "prison_escape" : gameOrDate as GameKey;
  const date = legacyCall ? gameOrDate as EventDate : dateOrIndex as EventDate;
  const slotIndex = legacyCall ? dateOrIndex : slotIndexArg!;
  const def = getSlotDefinition(game, date, slotIndex);
  return new Date(`${date}T${def.startTime24}:00${TZ_OFFSET}`);
}

export function getSlotCloseInstant(game: GameKey, date: EventDate, slotIndex: number): Date {
  return new Date(
    getSlotStartInstant(game, date, slotIndex).getTime() - SLOT.closeMinutesBeforeStart * 60_000,
  );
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

export function isSlotPast(game: GameKey, date: EventDate, slotIndex: number, now?: Date): boolean;
/** Backwards-compatible Prison Escape check. */
export function isSlotPast(date: EventDate, slotIndex: number, now?: Date): boolean;
export function isSlotPast(
  gameOrDate: GameKey | EventDate,
  dateOrIndex: EventDate | number,
  indexOrNow?: number | Date,
  nowArg?: Date,
): boolean {
  const legacyCall = typeof dateOrIndex === "number";
  const game: GameKey = legacyCall ? "prison_escape" : gameOrDate as GameKey;
  const date = legacyCall ? gameOrDate as EventDate : dateOrIndex as EventDate;
  const slotIndex = legacyCall ? dateOrIndex : indexOrNow as number;
  const now = legacyCall
    ? (indexOrNow instanceof Date ? indexOrNow : getServerNow())
    : (nowArg ?? getServerNow());
  return now.getTime() >= getSlotCloseInstant(game, date, slotIndex).getTime();
}

export function getDefaultEventDate(game: GameKey, now?: Date): EventDate;
/** Backwards-compatible Prison Escape default date. */
export function getDefaultEventDate(now?: Date): EventDate;
export function getDefaultEventDate(gameOrNow: GameKey | Date = new Date(), nowArg?: Date): EventDate {
  const legacyCall = gameOrNow instanceof Date;
  const game: GameKey = legacyCall ? "prison_escape" : gameOrNow;
  const now = legacyCall ? gameOrNow : nowArg ?? new Date();
  for (const date of EVENT_DATES) {
    const lastSlot = getSlotCount(game, date) - 1;
    if (!isSlotPast(game, date, lastSlot, now)) {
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
