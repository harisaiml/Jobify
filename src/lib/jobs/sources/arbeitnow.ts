import { z } from "zod";
import type { JobSource, NormalizedJob } from "@/lib/jobs/sources/types";
import { stripHtml } from "@/lib/jobs/sources/types";

const jobSchema = z.object({
  slug: z.string().trim().min(1),
  company_name: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string().default(""),
  remote: z.boolean(),
  url: z.string().url(),
  tags: z.array(z.string()).default([]),
  job_types: z.array(z.string()).default([]),
  location: z.string().nullish(),
  created_at: z.number().finite().nullish(),
});
const feedSchema = z.object({
  data: z.array(z.unknown()),
  links: z.object({ next: z.string().url().nullable().optional() }).optional(),
});
const MAX_FEED_PAGES = 15;

export function normalizeArbeitnowJob(input: unknown): NormalizedJob | null {
  const parsed = jobSchema.safeParse(input);
  if (!parsed.success) return null;
  const job = parsed.data;
  const workplaceDetails = [job.location, ...job.tags, ...job.job_types]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLowerCase();
  const workplaceType = job.remote
    ? "remote"
    : /\bhybrid\b/.test(workplaceDetails)
      ? "hybrid"
      : /\b(on[- ]?site|in[- ]person|office[- ]based)\b/.test(workplaceDetails)
        ? "onsite"
        : "unknown";
  return {
    source: "arbeitnow",
    sourceId: job.slug,
    title: job.title,
    company: job.company_name,
    location: job.location?.trim() || "Unspecified",
    isRemote: job.remote,
    workplaceType,
    salary: null,
    description: stripHtml(job.description),
    applyUrl: job.url,
    sourceUrl: job.url,
    postedAt:
      typeof job.created_at === "number"
        ? new Date(job.created_at * 1000)
        : null,
    tags: [...job.tags, ...job.job_types],
  };
}

export const arbeitnowSource: JobSource = {
  name: "arbeitnow",
  async fetchJobs() {
    const jobs: NormalizedJob[] = [];
    let nextUrl: string | null = "https://www.arbeitnow.com/api/job-board-api";
    const visited = new Set<string>();
    for (
      let page = 0;
      nextUrl && page < MAX_FEED_PAGES && !visited.has(nextUrl);
      page += 1
    ) {
      if (new URL(nextUrl).origin !== "https://www.arbeitnow.com") {
        throw new Error(
          "Arbeitnow API returned a pagination link outside its official domain.",
        );
      }
      visited.add(nextUrl);
      const response = await fetch(nextUrl, {
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error(`Arbeitnow API returned HTTP ${response.status}.`);
      const envelope = feedSchema.safeParse(await response.json());
      if (!envelope.success)
        throw new Error("Arbeitnow API returned an unexpected response.");
      for (const item of envelope.data.data) {
        const job = normalizeArbeitnowJob(item);
        if (job) jobs.push(job);
      }
      nextUrl = envelope.data.links?.next ?? null;
    }
    if (nextUrl && visited.has(nextUrl))
      throw new Error("The job feed returned a pagination loop.");
    return { jobs, complete: nextUrl === null };
  },
};
