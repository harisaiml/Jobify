import { describe, expect, it } from "vitest";
import {
  decideRateLimit,
  RATE_LIMIT_MAX_REQUESTS,
  rateLimitRetentionCutoff,
  RATE_LIMIT_WINDOW_MS,
  rateLimitBucketKey,
} from "../../../src/lib/resume/rate-limit-core";

describe("rate limit core", () => {
  it("creates stable keyed buckets without retaining the client key", () => {
    const first = rateLimitBucketKey("match", "198.51.100.7", "test-secret");
    expect(first).toBe(
      rateLimitBucketKey("match", "198.51.100.7", "test-secret"),
    );
    expect(first).not.toContain("198.51.100.7");
    expect(
      rateLimitBucketKey("upload", "198.51.100.7", "test-secret"),
    ).not.toBe(first);
    expect(
      rateLimitBucketKey("match", "198.51.100.7", "another-secret"),
    ).not.toBe(first);
  });

  it("allows the configured request count and blocks the next request", () => {
    const now = new Date("2026-12-19T12:00:00.000Z");
    const startedAt = new Date(now.getTime() - 1_000);
    expect(decideRateLimit(RATE_LIMIT_MAX_REQUESTS, startedAt, now)).toEqual({
      allowed: true,
      retryAfterSeconds: 0,
    });
    expect(
      decideRateLimit(RATE_LIMIT_MAX_REQUESTS + 1, startedAt, now),
    ).toEqual({ allowed: false, retryAfterSeconds: 599 });
  });

  it("allows requests after the fixed window expires", () => {
    const startedAt = new Date("2026-12-19T12:00:00.000Z");
    const now = new Date(startedAt.getTime() + RATE_LIMIT_WINDOW_MS);
    expect(
      decideRateLimit(RATE_LIMIT_MAX_REQUESTS + 1, startedAt, now),
    ).toEqual({ allowed: true, retryAfterSeconds: 0 });
  });

  it("sets the limiter cleanup cutoff one day before the refresh time", () => {
    const now = new Date("2026-12-19T12:00:00.000Z");
    expect(rateLimitRetentionCutoff(now)).toEqual(
      new Date("2026-12-18T12:00:00.000Z"),
    );
  });
});
