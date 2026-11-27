import type { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { consumeRateLimitBucket } from "./db";

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();

export function getClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const addresses = forwarded.split(",").map((value) => value.trim()).filter(Boolean);
    const proxySuppliedAddress = addresses.at(-1);
    if (proxySuppliedAddress) return proxySuppliedAddress;
  }
  return "127.0.0.1";
}

function checkLocalRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}): { allowed: boolean; retryAfterSec: number } {
  const { key, limit, windowMs, nowMs = Date.now() } = params;
  const cutoff = nowMs - windowMs;
  const existing = buckets.get(key);
  const recent = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

  if (recent.length >= limit) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    buckets.set(key, { timestamps: recent });
    return { allowed: false, retryAfterSec };
  }

  recent.push(nowMs);
  buckets.set(key, { timestamps: recent });

  // Opportunistic cleanup to keep map bounded
  if (buckets.size > 5000) {
    for (const [k, entry] of buckets.entries()) {
      if (entry.timestamps.every((t) => t <= cutoff)) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}): Promise<{ allowed: boolean; retryAfterSec: number }> {
  if (process.env.NODE_ENV !== "production" && process.env.DISABLE_RATE_LIMIT === "1") {
    return { allowed: true, retryAfterSec: 0 };
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Shared rate limiting requires Supabase configuration in production");
    }
    return checkLocalRateLimit(params);
  }

  const bucketHash = createHash("sha256").update(params.key).digest("hex");
  return consumeRateLimitBucket({
    bucketHash,
    limit: params.limit,
    windowMs: params.windowMs,
  });
}
