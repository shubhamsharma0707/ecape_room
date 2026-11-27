import { NextRequest } from "next/server";
import { z } from "zod";
import { isAdminRequestAuthenticated } from "@/lib/admin-auth";
import { adminDeleteTeam } from "@/lib/db";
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
    return apiError("VALIDATION_ERROR", "Invalid team ID.");
  }

  try {
    const deleted = await adminDeleteTeam(id);
    if (!deleted) {
      return apiError("NOT_FOUND", "Team not found.");
    }
    return apiSuccess({ ok: true });
  } catch {
    return apiError("SERVER_ERROR", "Could not delete team.");
  }
}
