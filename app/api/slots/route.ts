import { NextRequest } from "next/server";
import { EVENT_DATES, GAMES, type EventDate } from "@/lib/config";
import { fetchPublicSlotAggregates } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/errors";
import { buildPublicDaySlots, type SlotTeamSummary } from "@/lib/slots";
import { getServerNow } from "@/lib/time";
import { gameSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const gameParam = req.nextUrl.searchParams.get("game");
  const parsedGame = gameSchema.safeParse(gameParam);
  if (!parsedGame.success) {
    return apiError("VALIDATION_ERROR", "Invalid or missing game parameter.", {
      game: "Expected 'mafia' or 'prison_escape'",
    });
  }

  const game = parsedGame.data;

  try {
    const now = getServerNow();
    const { teamCounts, blockedSlots } = await fetchPublicSlotAggregates(game);

    const teamsByDate = new Map<EventDate, Map<number, SlotTeamSummary>>();
    const blockedByDate = new Map<EventDate, Set<number>>();
    for (const date of EVENT_DATES) {
      teamsByDate.set(date, new Map());
      blockedByDate.set(date, new Set());
    }

    for (const row of teamCounts) {
      const map = teamsByDate.get(row.event_date as EventDate);
      if (map) {
        const existing = map.get(row.slot_index);
        map.set(row.slot_index, {
          // Aggregate defensively so duplicate/corrupt rows can never make a
          // populated slot look empty just because a later row overwrote it.
          memberCount: (existing?.memberCount ?? 0) + row.member_count,
          // Only a single team can safely accept more joiners.
          openToJoiners: !existing && row.open_to_joiners,
        });
      }
    }

    for (const row of blockedSlots) {
      const set = blockedByDate.get(row.event_date as EventDate);
      if (set) {
        set.add(row.slot_index);
      }
    }

    const days = EVENT_DATES.map((date) => ({
      date,
      slots: buildPublicDaySlots({
        game,
        date,
        teamsBySlot: teamsByDate.get(date)!,
        blockedSlots: blockedByDate.get(date)!,
        now,
      }),
    }));

    return apiSuccess({
      ok: true,
      serverTime: now.toISOString(),
      game,
      maxTeamSize: GAMES[game].maxTeamSize,
      days,
    });
  } catch {
    return apiError("SERVER_ERROR", "Could not load slot availability. Please try again.");
  }
}
