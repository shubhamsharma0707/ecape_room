import { NextRequest } from "next/server";
import { fakeHoneypotSuccess, mapRpcResultToResponse } from "@/lib/booking-response";
import { EVENT_DATES } from "@/lib/config";
import { rpcCreatePreformedTeam } from "@/lib/db";
import { apiError } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { getServerNow } from "@/lib/time";
import { logDatabaseFailure } from "@/lib/safe-db-error";
import { createTeamSchema, gameSchema, zodIssuesToFields } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  let rl: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    rl = await checkRateLimit({
      key: `booking:${ip}`,
      limit: 10,
      windowMs: 60_000,
    });
  } catch {
    return apiError("SERVER_ERROR", "Could not verify request limits. Please try again.");
  }
  if (!rl.allowed) {
    return apiError(
      "RATE_LIMITED",
      "Too many attempts. Please wait a minute.",
      undefined,
      { "Retry-After": String(rl.retryAfterSec) },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("VALIDATION_ERROR", "Invalid request body.");
  }

  const bodyObj = (rawBody && typeof rawBody === "object" ? rawBody : {}) as Record<string, unknown>;
  if (typeof bodyObj.website === "string" && bodyObj.website.trim().length > 0) {
    const safeGame = gameSchema.safeParse(bodyObj.game);
    return fakeHoneypotSuccess({
      game: safeGame.success ? safeGame.data : "mafia",
      date: EVENT_DATES[0],
      slotIndex: 0,
      teamType: "preformed",
      teamName: "Team",
      filled: 2,
      openToJoiners: false,
    });
  }

  const parsed = createTeamSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      "Please check the highlighted fields.",
      zodIssuesToFields(parsed.error.issues),
    );
  }

  const data = parsed.data;
  try {
    const result = await rpcCreatePreformedTeam({
      game: data.game,
      date: data.date,
      slotIndex: data.slotIndex,
      teamName: data.teamName,
      leaderName: data.leaderName,
      leaderPhone: data.leaderPhone,
      memberNames: data.memberNames,
      // Teams stay joinable until their configured capacity is reached.
      openToJoiners: true,
      now: getServerNow(),
    });
    return mapRpcResultToResponse(result, data.game);
  } catch (error) {
    logDatabaseFailure("create_preformed_team", error);
    return apiError("SERVER_ERROR", "Could not complete booking. Please try again.");
  }
}
