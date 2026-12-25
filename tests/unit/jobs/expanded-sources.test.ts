import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { normalizeJobicyJob, jobicySource } from "@/lib/jobs/sources/jobicy";
import { normalizeYubhubJob, yubhubSource } from "@/lib/jobs/sources/yubhub";
import jobicy from "../../fixtures/jobs/jobicy.json";
import yubhub from "../../fixtures/jobs/yubhub.json";

const now = new Date("2026-12-25T00:00:00Z");
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("expanded job sources", () => {
  it("normalizes a public Jobicy listing and keeps its original link", () => {
    expect(normalizeJobicyJob(jobicy, now)).toMatchObject({
      source: "jobicy",
      sourceId: String(jobicy.id),
      title: jobicy.jobTitle,
      applyUrl: jobicy.url,
      sourceUrl: jobicy.url,
      isRemote: true,
      workplaceType: "remote",
    });
    expect(
      normalizeJobicyJob({ ...jobicy, expiryDate: "2020-01-01" }, now),
    ).toBeNull();
    expect(
      normalizeJobicyJob({ ...jobicy, url: "https://example.com/job" }, now),
    ).toBeNull();
    expect(normalizeJobicyJob({ id: 1 }, now)).toBeNull();
  });

  it("keeps YubHub skills, work modes and application links", () => {
    const job = normalizeYubhubJob(yubhub, now);
    expect(job).toMatchObject({
      source: "yubhub",
      sourceId: yubhub.identifier.value,
      title: yubhub.title,
      applyUrl: yubhub["x-apply-url"],
      sourceUrl: "https://yubhub.co",
      workplaceType: "onsite",
      isRemote: false,
    });
    expect(job?.providedSkills).toContainEqual({
      name: "Packaging design",
      importance: "required",
    });
    expect(job?.providedSkills).toContainEqual({
      name: "Photoshop",
      importance: "nice_to_have",
    });
    expect(
      normalizeYubhubJob({ ...yubhub, "x-work-arrangement": "hybrid" }, now)
        ?.workplaceType,
    ).toBe("hybrid");
    expect(
      normalizeYubhubJob({ ...yubhub, "x-work-arrangement": null }, now)
        ?.workplaceType,
    ).toBe("unknown");
    expect(
      normalizeYubhubJob({ ...yubhub, validThrough: "2020-01-01" }, now),
    ).toBeNull();
    expect(normalizeYubhubJob({ title: "Incomplete" }, now)).toBeNull();
  });

  it("skips malformed records in a partial feed", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ jobs: [jobicy, { id: "bad" }] }),
    );
    const result = await jobicySource.fetchJobs();
    expect(result.complete).toBe(false);
    expect(result.jobs).toHaveLength(1);
  });

  it("loads bounded category samples and marks the feed partial", async () => {
    const fetchFeed = vi.fn(async () => Response.json({ jobs: [yubhub, {}] }));
    vi.stubGlobal("fetch", fetchFeed);
    const result = await yubhubSource.fetchJobs();
    expect(fetchFeed).toHaveBeenCalledTimes(8);
    expect(result.complete).toBe(false);
    expect(result.jobs).toHaveLength(8);
    expect(result.jobs.every((job) => job.source === "yubhub")).toBe(true);
  });
});
