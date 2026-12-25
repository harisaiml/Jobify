import { z } from "zod";
import type { JobSource, NormalizedJob } from "@/lib/jobs/sources/types";
import { parsePostedDate, stripHtml } from "@/lib/jobs/sources/types";

const jobSchema = z.object({
  id: z.union([z.number().int().positive(), z.string().min(1)]),
  jobTitle: z.string().trim().min(1).max(300),
  companyName: z.string().trim().min(1).max(240),
  url: z.string().url(),
  jobDescription: z.string().default(""),
  jobGeo: z.string().nullish(),
  jobIndustry: z.array(z.string()).default([]),
  pubDate: z.string().nullish(),
  expiryDate: z.string().nullish(),
  salaryMin: z.number().nullable().optional(),
  salaryMax: z.number().nullable().optional(),
  salaryCurrency: z.string().nullish(),
  salaryPeriod: z.string().nullish(),
});

const feedSchema = z.object({
  jobs: z.array(z.unknown()),
  success: z.boolean().optional(),
});

export function normalizeJobicyJob(
  input: unknown,
  now = new Date(),
): NormalizedJob | null {
  const parsed = jobSchema.safeParse(input);
  if (!parsed.success) return null;
  const job = parsed.data;
  const url = new URL(job.url);
  if (
    url.protocol !== "https:" ||
    !["jobicy.com", "www.jobicy.com"].includes(url.hostname)
  )
    return null;
  const expiry = parsePostedDate(job.expiryDate ?? undefined);
  if (expiry && expiry <= now) return null;
  const salary = [job.salaryMin, job.salaryMax].filter(
    (value): value is number => typeof value === "number" && value > 0,
  );
  return {
    source: "jobicy",
    sourceId: String(job.id),
    title: job.jobTitle,
    company: job.companyName,
    location: job.jobGeo?.trim() || "Remote",
    isRemote: true,
    workplaceType: "remote",
    salary: salary.length
      ? `${job.salaryCurrency ?? ""} ${[...new Set(salary)].join("–")} ${job.salaryPeriod ?? ""}`.trim()
      : null,
    description: stripHtml(job.jobDescription),
    applyUrl: job.url,
    sourceUrl: job.url,
    postedAt: parsePostedDate(job.pubDate ?? undefined),
    tags: job.jobIndustry,
  };
}

export const jobicySource: JobSource = {
  name: "jobicy",
  async fetchJobs() {
    const response = await fetch("https://jobicy.com/api/jobs?count=50", {
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!response.ok)
      throw new Error(`Jobicy API returned HTTP ${response.status}.`);
    const feed = feedSchema.safeParse(await response.json());
    if (!feed.success || feed.data.success === false)
      throw new Error("Jobicy returned an unexpected response.");
    const jobs = feed.data.jobs.flatMap((item) => {
      const job = normalizeJobicyJob(item);
      return job ? [job] : [];
    });
    return { jobs, complete: false };
  },
};
