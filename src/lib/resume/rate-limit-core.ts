import { createHmac } from "node:crypto";

export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const RATE_LIMIT_MAX_REQUESTS = 5;
export const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;

export function rateLimitRetentionCutoff(now: Date): Date {
  return new Date(now.getTime() - RATE_LIMIT_RETENTION_MS);
}

export type RateLimitDecision = {
  allowed: boolean;
  retryAfterSeconds: number;
};

export function rateLimitBucketKey(
  scope: string,
  clientKey: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(`${scope}:${clientKey}`, "utf8")
    .digest("hex");
}

export function decideRateLimit(
  requestCount: number,
  windowStartedAt: Date,
  now: Date,
): RateLimitDecision {
  const resetAt = windowStartedAt.getTime() + RATE_LIMIT_WINDOW_MS;
  if (resetAt <= now.getTime() || requestCount <= RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000)),
  };
}
