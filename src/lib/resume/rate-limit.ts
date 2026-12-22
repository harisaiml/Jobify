import { sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { rateLimitWindows } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { hasValidEncryptionKey } from "@/lib/resume/encryption";
import {
  decideRateLimit,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
  rateLimitBucketKey,
  type RateLimitDecision,
} from "@/lib/resume/rate-limit-core";

export type RateLimitResult = RateLimitDecision & { available: boolean };

async function takeLimitedRequest(
  scope: string,
  clientKey: string,
  nowMs = Date.now(),
): Promise<RateLimitResult> {
  const secret = env.ENCRYPTION_KEY;
  if (!env.DATABASE_URL || !secret || !hasValidEncryptionKey()) {
    return { available: false, allowed: false, retryAfterSeconds: 0 };
  }

  const now = new Date(nowMs);
  const expiredBefore = new Date(nowMs - RATE_LIMIT_WINDOW_MS);
  const nowIso = now.toISOString();
  const expiredBeforeIso = expiredBefore.toISOString();
  const key = rateLimitBucketKey(scope, clientKey, secret);

  try {
    const [bucket] = await db
      .insert(rateLimitWindows)
      .values({
        key,
        windowStartedAt: sql`${nowIso}::timestamptz`,
        requestCount: 1,
      })
      .onConflictDoUpdate({
        target: rateLimitWindows.key,
        set: {
          windowStartedAt: sql`case when ${rateLimitWindows.windowStartedAt} <= ${expiredBeforeIso}::timestamptz then ${nowIso}::timestamptz else ${rateLimitWindows.windowStartedAt} end`,
          requestCount: sql`case when ${rateLimitWindows.windowStartedAt} <= ${expiredBeforeIso}::timestamptz then 1 else least(${rateLimitWindows.requestCount} + 1, ${RATE_LIMIT_MAX_REQUESTS + 1}) end`,
        },
      })
      .returning({
        requestCount: rateLimitWindows.requestCount,
        windowStartedAt: rateLimitWindows.windowStartedAt,
      });

    if (!bucket)
      return { available: false, allowed: false, retryAfterSeconds: 0 };
    return {
      available: true,
      ...decideRateLimit(bucket.requestCount, bucket.windowStartedAt, now),
    };
  } catch (error) {
    const cause =
      typeof error === "object" && error !== null && "cause" in error
        ? error.cause
        : undefined;
    const diagnostic = cause instanceof Error ? cause : error;
    const message = diagnostic instanceof Error ? diagnostic.message : "";
    const code =
      typeof diagnostic === "object" &&
      diagnostic !== null &&
      "code" in diagnostic
        ? String(diagnostic.code)
        : undefined;
    const reason = /getaddrinfo|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|timeout/i.test(
      message,
    )
      ? "network"
      : /password|authentication|SASL/i.test(message)
        ? "authentication"
        : /permission denied|not authorized/i.test(message)
          ? "permission"
          : /does not exist|undefined table|schema/i.test(message)
            ? "schema"
            : "unknown";
    const safeDetail = message
      .replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[database connection]")
      .replace(/password\s*[:=]\s*[^\s,;]+/gi, "password=[redacted]")
      .replace(/(postgres\.[a-z0-9]+:)[^@\s]+@/gi, "$1[redacted]@")
      .slice(0, 240);
    console.error("[resume] rate limit database check failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      causeName: diagnostic instanceof Error ? diagnostic.name : undefined,
      code,
      reason,
      detail: safeDetail || undefined,
    });
    return { available: false, allowed: false, retryAfterSeconds: 0 };
  }
}

export function takeResumeUploadRequest(
  clientKey: string,
  nowMs?: number,
): Promise<RateLimitResult> {
  return takeLimitedRequest("resume-upload", clientKey, nowMs);
}

export function takeResumeUpdateRequest(
  clientKey: string,
  nowMs?: number,
): Promise<RateLimitResult> {
  return takeLimitedRequest("resume-update", clientKey, nowMs);
}

export function takeResumeDeleteRequest(
  clientKey: string,
  nowMs?: number,
): Promise<RateLimitResult> {
  return takeLimitedRequest("resume-delete", clientKey, nowMs);
}

export function takeMatchRequest(
  clientKey: string,
  nowMs?: number,
): Promise<RateLimitResult> {
  return takeLimitedRequest("match", clientKey, nowMs);
}
