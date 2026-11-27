import { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, isHttpsRequest } from "@/lib/admin-auth";
import { apiSuccess } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const res = apiSuccess({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return res;
}
