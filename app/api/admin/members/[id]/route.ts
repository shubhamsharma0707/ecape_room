import { NextRequest } from "next/server";
import { z } from "zod";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { adminRemoveSoloMember } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isAdminRequestAuthenticated(req)) {
    return apiError("UNAUTHORIZED", "Admin authentication required.");
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return apiError("VALIDATION_ERROR", "Invalid member ID.");
  }

  try {
    const res = await adminRemoveSoloMember(id);
    if (!res.ok) {
      if (res.reason === "not_found") {
        return apiError("NOT_FOUND", "Member not found.");
      }
      return apiError("VALIDATION_ERROR", "Only solo joiners can be removed individually.");
    }
    return apiSuccess({ ok: true, teamDeleted: res.teamDeleted });
  } catch {
    return apiError("SERVER_ERROR", "Could not remove member.");
  }
}
