import { NextRequest } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { EVENT_DATES, GAMES, type EventDate, type GameKey } from "@/lib/config";
import { fetchAdminData } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/errors";
import { getSlotStatus } from "@/lib/slots";
import { getServerNow, getSlotCount, getSlotDefinition, isSlotPast } from "@/lib/time";
import { eventDateSchema, gameSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return apiError("UNAUTHORIZED", "Admin authentication required.");
  }

  const gameParam = req.nextUrl.searchParams.get("game");
  const dateParam = req.nextUrl.searchParams.get("date");

  let gameFilter: GameKey | undefined;
  let dateFilter: EventDate | undefined;

  if (gameParam) {
    const parsed = gameSchema.safeParse(gameParam);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid game filter.");
    }
    gameFilter = parsed.data;
  }

  if (dateParam) {
    const parsed = eventDateSchema.safeParse(dateParam);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid date filter.");
    }
    dateFilter = parsed.data;
  }

  try {
    const now = getServerNow();
    const { teams, blockedSlots } = await fetchAdminData({
      game: gameFilter,
      date: dateFilter,
    });

    const teamMap = new Map<string, (typeof teams)[number]>();
    for (const t of teams) {
      teamMap.set(`${t.game}:${t.event_date}:${t.slot_index}`, t);
    }

    const blockMap = new Map<string, (typeof blockedSlots)[number]>();
    for (const b of blockedSlots) {
      blockMap.set(`${b.game}:${b.event_date}:${b.slot_index}`, b);
    }

    const gamesList: GameKey[] = gameFilter ? [gameFilter] : ["mafia", "prison_escape"];
    const datesList: EventDate[] = dateFilter ? [dateFilter] : [...EVENT_DATES];

    const rows = [];
    for (const g of gamesList) {
      const max = GAMES[g].maxTeamSize;
      for (const d of datesList) {
        for (let slotIndex = 0; slotIndex < getSlotCount(g, d); slotIndex++) {
          const key = `${g}:${d}:${slotIndex}`;
          const team = teamMap.get(key) ?? null;
          const block = blockMap.get(key) ?? null;
          const status = getSlotStatus({
            isPast: isSlotPast(g, d, slotIndex, now),
            isBlocked: Boolean(block),
            team: team
              ? {
                  memberCount: team.members.length,
                  openToJoiners: team.members.length < max,
                }
              : null,
            maxTeamSize: max,
          });
          rows.push({
            game: g,
            gameName: GAMES[g].name,
            venue: GAMES[g].venue,
            date: d,
            slotIndex,
            slotLabel: getSlotDefinition(g, d, slotIndex).label,
            status,
            blocked: Boolean(block),
            blockReason: block?.reason ?? null,
            max,
            team: team
              ? {
                  id: team.id,
                  teamName: team.team_name,
                  teamType: team.team_type,
                  openToJoiners: team.members.length < max,
                  bookingCode: team.booking_code,
                  createdAt: team.created_at,
                  members: team.members,
                }
              : null,
          });
        }
      }
    }

    const totalTeams = teams.length;
    const totalPlayers = teams.reduce((sum, t) => sum + t.members.length, 0);
    const openTeams = teams.filter(
      (t) => t.members.length < GAMES[t.game].maxTeamSize,
    ).length;

    return apiSuccess({
      ok: true,
      serverTime: now.toISOString(),
      summary: { totalTeams, totalPlayers, openTeams },
      rows,
    });
  } catch {
    return apiError("SERVER_ERROR", "Could not fetch admin bookings.");
  }
}
