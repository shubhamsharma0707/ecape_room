import { NextRequest } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isHttpsRequest,
  verifyPasscodeConstantTime,
} from "@/lib/admin-auth";
import { ADMIN_SESSION_TTL_SECONDS } from "@/lib/config";
import { apiError, apiSuccess } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  passcode: z.string().min(1, "Passcode is required"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  let rl: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    rl = await checkRateLimit({
      key: `admin-login:${ip}`,
      limit: 5,
      windowMs: 60_000,
    });
  } catch {
    return apiError("SERVER_ERROR", "Could not verify request limits. Please try again.");
  }
  if (!rl.allowed) {
    return apiError(
      "RATE_LIMITED",
      "Too many login attempts. Please wait a minute.",
      undefined,
      { "Retry-After": String(rl.retryAfterSec) },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("VALIDATION_ERROR", "Invalid request body.");
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Passcode is required.", {
      passcode: "Enter the admin passcode",
    });
  }

  if (!verifyPasscodeConstantTime(parsed.data.passcode)) {
    return apiError("UNAUTHORIZED", "Incorrect passcode.");
  }

  const token = createAdminSessionToken();
  const res = apiSuccess({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });
  return res;
}
