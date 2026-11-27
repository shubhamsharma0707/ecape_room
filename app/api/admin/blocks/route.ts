import { NextRequest } from "next/server";
import { z } from "zod";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { adminBlockSlot, adminUnblockSlot } from "@/lib/db";
import { getSlotCount } from "@/lib/time";
import { apiError, apiSuccess } from "@/lib/errors";
import { eventDateSchema, gameSchema, slotIndexSchema, zodIssuesToFields } from "@/lib/validation";

export const dynamic = "force-dynamic";

const blockSchema = z.object({
  game: gameSchema,
  date: eventDateSchema,
  slotIndex: slotIndexSchema,
  reason: z.string().trim().max(120).optional(),
}).superRefine((data, ctx) => {
  if (data.slotIndex >= getSlotCount(data.game, data.date)) {
    ctx.addIssue({ code: "custom", path: ["slotIndex"], message: "Choose a valid slot for this game and date" });
  }
});

const unblockSchema = z.object({
  game: gameSchema,
  date: eventDateSchema,
  slotIndex: slotIndexSchema,
}).superRefine((data, ctx) => {
  if (data.slotIndex >= getSlotCount(data.game, data.date)) {
    ctx.addIssue({ code: "custom", path: ["slotIndex"], message: "Choose a valid slot for this game and date" });
  }
});

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return apiError("UNAUTHORIZED", "Admin authentication required.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("VALIDATION_ERROR", "Invalid request body.");
  }

  const parsed = blockSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid block payload.", zodIssuesToFields(parsed.error.issues));
  }

  try {
    await adminBlockSlot(parsed.data);
    return apiSuccess({ ok: true });
  } catch {
    return apiError("SERVER_ERROR", "Could not block slot.");
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequestAuthenticated(req)) {
    return apiError("UNAUTHORIZED", "Admin authentication required.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("VALIDATION_ERROR", "Invalid request body.");
  }

  const parsed = unblockSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid unblock payload.", zodIssuesToFields(parsed.error.issues));
  }

  try {
    await adminUnblockSlot(parsed.data);
    return apiSuccess({ ok: true });
  } catch {
    return apiError("SERVER_ERROR", "Could not unblock slot.");
  }
}
