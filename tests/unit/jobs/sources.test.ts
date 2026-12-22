import { describe, expect, it } from "vitest";
import { normalizeArbeitnowJob } from "@/lib/jobs/sources/arbeitnow";
import { normalizeRemotiveJob } from "@/lib/jobs/sources/remotive";
import { parsePostedDate, stripHtml } from "@/lib/jobs/sources/types";

describe("job source normalization", () => {
  it("keeps Remotive IDs and URLs stable and strips description markup", () => {
    const job = normalizeRemotiveJob({
      id: 123,
      title: " ML Engineer ",
      company_name: " Northstar ",
      url: "https://jobs.example/123",
      description: "<p>Build models</p><script>alert(1)</script>",
      publication_date: "2026-12-20T12:00:00Z",
      tags: ["Python"],
    });

    expect(job).toMatchObject({
      source: "remotive",
      sourceId: "123",
      title: "ML Engineer",
      company: "Northstar",
      isRemote: true,
      workplaceType: "remote",
      applyUrl: "https://jobs.example/123",
      sourceUrl: "https://jobs.example/123",
      description: "Build models",
      tags: ["Python"],
    });
  });

  it("uses only Arbeitnow's explicit remote flag", () => {
    const base = {
      slug: "data-analyst-1",
      company_name: "Fieldnote",
      title: "Data Analyst",
      description: "<div>Use SQL &amp; Python</div>",
      url: "https://jobs.example/analyst",
      tags: [],
      job_types: [],
      location: "Berlin",
    };

    expect(normalizeArbeitnowJob({ ...base, remote: true })).toMatchObject({
      source: "arbeitnow",
      sourceId: "data-analyst-1",
      isRemote: true,
      workplaceType: "remote",
      description: "Use SQL & Python",
    });
    expect(normalizeArbeitnowJob({ ...base, remote: false })?.isRemote).toBe(
      false,
    );
    expect(
      normalizeArbeitnowJob({
        ...base,
        remote: false,
        job_types: ["Hybrid"],
      })?.workplaceType,
    ).toBe("hybrid");
    expect(
      normalizeArbeitnowJob({ ...base, remote: false })?.workplaceType,
    ).toBe("unknown");
    expect(
      normalizeArbeitnowJob({
        ...base,
        remote: false,
        job_types: ["On-site"],
      })?.workplaceType,
    ).toBe("onsite");
  });

  it("skips malformed feed records and handles invalid publication dates", () => {
    expect(normalizeRemotiveJob({ id: 1, title: "Missing URL" })).toBeNull();
    expect(normalizeArbeitnowJob({ slug: "bad", remote: "yes" })).toBeNull();
    expect(parsePostedDate("not-a-date")).toBeNull();
    expect(stripHtml("<p>A&nbsp; &amp; B</p>")).toBe("A & B");
  });
});
