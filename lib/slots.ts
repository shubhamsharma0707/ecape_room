import { GAMES, type EventDate, type GameKey } from "./config";
import { getSlotCount, isSlotPast } from "./time";

export type SlotStatus = "closed" | "available" | "open" | "booked" | "full";

export interface SlotTeamSummary {
  memberCount: number;
  openToJoiners: boolean;
}

export interface PublicSlotState {
  date: EventDate;
  slotIndex: number;
  status: SlotStatus;
  filled: number;
  max: number;
}

export function getSlotStatus(params: {
  isPast: boolean;
  isBlocked: boolean;
  team: SlotTeamSummary | null;
  maxTeamSize: number;
}): SlotStatus {
  const { isPast, isBlocked, team, maxTeamSize } = params;
  if (isPast || isBlocked) {
    return "closed";
  }
  if (!team) {
    return "available";
  }
  if (team.memberCount >= maxTeamSize) {
    return "full";
  }
  // Every team with remaining capacity accepts joiners, including existing
  // bookings that were created while the old opt-in flag was disabled.
  return "open";
}

export function buildPublicDaySlots(params: {
  game: GameKey;
  date: EventDate;
  teamsBySlot: Map<number, SlotTeamSummary>;
  blockedSlots: Set<number>;
  now?: Date;
}): PublicSlotState[] {
  const { game, date, teamsBySlot, blockedSlots, now = new Date() } = params;
  const max = GAMES[game].maxTeamSize;

  const slots: PublicSlotState[] = [];
  for (let slotIndex = 0; slotIndex < getSlotCount(game, date); slotIndex++) {
    const team = teamsBySlot.get(slotIndex) ?? null;
    const isBlocked = blockedSlots.has(slotIndex);
    const past = isSlotPast(game, date, slotIndex, now);
    const status = getSlotStatus({
      isPast: past,
      isBlocked,
      team,
      maxTeamSize: max,
    });
    slots.push({
      date,
      slotIndex,
      status,
      filled: team ? team.memberCount : 0,
      max,
    });
  }
  return slots;
}
