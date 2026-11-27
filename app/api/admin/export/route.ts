import { NextRequest, NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import type { EventDate, GameKey } from "@/lib/config";
import { fetchAdminData } from "@/lib/db";
import { apiError } from "@/lib/errors";
import { getSlotDefinition } from "@/lib/time";
import { eventDateSchema, gameSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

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
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid game filter.");
    gameFilter = parsed.data;
  }
  if (dateParam) {
    const parsed = eventDateSchema.safeParse(dateParam);
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid date filter.");
    dateFilter = parsed.data;
  }

  try {
    const { teams } = await fetchAdminData({ game: gameFilter, date: dateFilter });
    const sorted = [...teams].sort((a, b) => {
      if (a.event_date !== b.event_date) return a.event_date.localeCompare(b.event_date);
      if (a.slot_index !== b.slot_index) return a.slot_index - b.slot_index;
      return a.game.localeCompare(b.game);
    });

    const lines: string[] = [
      "game,date,slot,team_name,team_type,role,name,phone,booking_code",
    ];

    for (const team of sorted) {
      const slotLabel = getSlotDefinition(team.game, team.event_date as EventDate, team.slot_index).label;
      for (const m of team.members) {
        lines.push(
          [
            csvCell(team.game),
            csvCell(team.event_date),
            csvCell(slotLabel),
            csvCell(team.team_name),
            csvCell(team.team_type),
            csvCell(m.role),
            csvCell(m.name),
            csvCell(m.phone ?? ""),
            csvCell(team.booking_code),
          ].join(","),
        );
      }
    }

    const csv = lines.join("\n") + "\n";
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="escape-bookings.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return apiError("SERVER_ERROR", "Failed to export CSV.");
  }
}
