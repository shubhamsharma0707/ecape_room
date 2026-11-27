export const TZ = "Asia/Kolkata";
export const TZ_OFFSET = "+05:30";

export const EVENT_DATES = ["2026-11-28", "2026-11-29"] as const;
export type EventDate = (typeof EVENT_DATES)[number];

export const SLOT = {
  firstStartHour: 12,        // 12:00
  count: 6,                  // 12,1,2,3,4,5 → last slot 5:00–5:50 (confirmed by organizers)
  durationMin: 50,
  bufferMin: 10,
  closeMinutesBeforeStart: 0 // booking closes when slot start time is reached
} as const;

// Mafia uses a shorter round and a 10-minute reset. The 28 Nov schedule keeps
// the already-booked 1:00 PM reservation at its original time and skips the
// overlapping 12:40 PM round.
export const MAFIA_SLOT_START_MINUTES = {
  default: [720, 760, 800, 840, 880, 920, 960, 1000],
  "2026-11-28": [720, 780, 820, 860, 900, 940, 980],
} as const;
export const MAFIA_DURATION_MIN = 30;
export const SLOT_RESET_MIN = 10;

export const GAMES = {
  mafia: {
    slug: "mafia",
    name: "Mafia",
    tagline: "Trust no one. Suspect everyone.",
    venue: "C-011",
    maxTeamSize: 7,
    minPreformedTeamSize: 2,
    theme: "mafia",
  },
  prison_escape: {
    slug: "prison-escape",
    name: "Prison Escape",
    tagline: "Can you break out?",        // placeholder, not on the poster; organizers may edit
    venue: "A-401",
    maxTeamSize: 3,
    minPreformedTeamSize: 2,
    theme: "prison",
  },
} as const;

export type GameKey = keyof typeof GAMES;
export type GameConfig = (typeof GAMES)[GameKey];

export const RULES = {
  onePhonePerGame: true,        // a phone number may hold only ONE slot per game, but may book BOTH games (one slot in each)
  noPhoneTimeOverlap: true,     // the same phone cannot be in two games at the same date+slot
  allowPartialTeamsToOpenSeats: true, // show the "open remaining seats" checkbox
} as const;

export const BOOKING_CODE = {
  alphabet: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  length: 6,
} as const;

export const POLL_INTERVAL_MS = 10_000;
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

export function getGameBySlug(slug: string): { key: GameKey; config: GameConfig } | null {
  for (const key of Object.keys(GAMES) as GameKey[]) {
    if (GAMES[key].slug === slug) {
      return { key, config: GAMES[key] };
    }
  }
  return null;
}
