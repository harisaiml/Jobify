import { z } from "zod";
import { env } from "@/lib/env";
import type { JobSource, NormalizedJob } from "@/lib/jobs/sources/types";
import { parsePostedDate, stripHtml } from "@/lib/jobs/sources/types";

const jobSchema = z.object({
  id: z.union([z.string(), z.number()]),
  title: z.string().trim().min(1),
  company_name: z.string().trim().min(1),
  url: z.string().url(),
  description: z.string().default(""),
  candidate_required_location: z.string().nullish(),
  publication_date: z.string().nullish(),
  salary: z.string().nullish(),
  tags: z.array(z.string()).default([]),
  category: z.string().nullish(),
});
const feedSchema = z.object({ jobs: z.array(z.unknown()) });

export function normalizeRemotiveJob(input: unknown): NormalizedJob | null {
  const parsed = jobSchema.safeParse(input);
  if (!parsed.success) return null;
  const job = parsed.data;
  return {
    source: "remotive",
    sourceId: String(job.id),
    title: job.title,
    company: job.company_name,
    location: job.candidate_required_location?.trim() || "Remote",
    isRemote: true,
    workplaceType: "remote",
    salary: job.salary?.trim() || null,
    description: stripHtml(job.description),
    applyUrl: job.url,
    sourceUrl: job.url,
    postedAt: parsePostedDate(job.publication_date ?? undefined),
    tags: [...job.tags, ...(job.category ? [job.category] : [])],
  };
}

export const remotiveSource: JobSource = {
  name: "remotive",
  async fetchJobs() {
    const response = await fetch("https://remotive.com/api/remote-jobs", {
      headers: { "User-Agent": `Jobify (+${env.NEXT_PUBLIC_SITE_URL})` },
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (!response.ok)
      throw new Error(`Remotive API returned HTTP ${response.status}.`);
    const envelope = feedSchema.safeParse(await response.json());
    if (!envelope.success)
      throw new Error("Remotive API returned an unexpected response.");
    const jobs = envelope.data.jobs.flatMap((item) => {
      const job = normalizeRemotiveJob(item);
      return job ? [job] : [];
    });
    return { jobs, complete: true };
  },
};
