import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bookmarkListing,
  getTrackerSnapshot,
  readTrackedJobs,
  writeTrackedJobs,
} from "@/lib/job-tracker";

const listing = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Data Engineer",
  company: "Example Company",
  applyUrl: "https://example.com/roles/data",
};

afterEach(() => vi.unstubAllGlobals());

describe("job tracker", () => {
  it("ignores malformed stored entries", () => {
    expect(readTrackedJobs("not JSON")).toEqual([]);
    expect(
      readTrackedJobs(JSON.stringify([{ ...listing, status: "Unknown" }])),
    ).toEqual([]);
  });

  it("saves a role once and preserves its application status", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
      dispatchEvent: () => true,
    });
    bookmarkListing(listing);
    const [saved] = readTrackedJobs(getTrackerSnapshot());
    expect(saved?.status).toBe("Saved");
    if (!saved) throw new Error("Expected a saved listing");
    writeTrackedJobs([{ ...saved, status: "Interview" }]);
    bookmarkListing(listing);
    const jobs = readTrackedJobs(getTrackerSnapshot());
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.status).toBe("Interview");
    writeTrackedJobs([]);
    expect(readTrackedJobs(getTrackerSnapshot())).toEqual([]);
  });
});
