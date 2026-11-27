import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ADMIN_SESSION_TTL_SECONDS } from "./config";

export const ADMIN_COOKIE_NAME = "escape_admin_session";

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("ADMIN_SESSION_SECRET must be set (32+ chars recommended)");
  }
  return secret;
}

export function verifyPasscodeConstantTime(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSCODE;
  if (!expected) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function createAdminSessionToken(nowMs: number = Date.now()): string {
  const expMs = nowMs + ADMIN_SESSION_TTL_SECONDS * 1000;
  const payload = String(expMs);
  const sig = createHmac("sha256", getSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined, nowMs: number = Date.now()): boolean {
  if (!token) return false;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!/^\d+$/.test(payload) || !/^[0-9a-f]{64}$/i.test(sig)) {
    return false;
  }
  const expMs = Number(payload);
  if (!Number.isFinite(expMs) || expMs <= nowMs) {
    return false;
  }

  let expectedSig: string;
  try {
    expectedSig = createHmac("sha256", getSecret()).update(payload).digest("hex");
  } catch {
    return false;
  }

  const a = Buffer.from(sig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function isAdminRequestAuthenticated(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function isAdminServerAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0]?.trim() === "https";
  }
  return req.nextUrl.protocol === "https:";
}
