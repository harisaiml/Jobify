import { z } from "zod";
import type { JobSource, NormalizedJob } from "@/lib/jobs/sources/types";
import { parsePostedDate } from "@/lib/jobs/sources/types";
import { normalizeSkillName, skillSlug } from "@/lib/skills/normalize";

const categories = [
  "engineering",
  "marketing",
  "design",
  "finance",
  "healthcare",
  "education",
  "operations",
  "human-resources",
];
const jobSchema = z.object({
  identifier: z.object({ value: z.string().trim().min(1).max(240) }),
  title: z.string().trim().min(1).max(300),
  hiringOrganization: z.object({ name: z.string().trim().min(1).max(240) }),
  url: z.string().url(),
  "x-apply-url": z.string().url().nullish(),
  "x-work-arrangement": z.string().nullish(),
  "x-salary-range": z.string().max(240).nullish(),
  "x-skills-required": z.array(z.string()).nullish(),
  "x-skills-preferred": z.array(z.string()).nullish(),
  jobLocationType: z.string().nullish(),
  jobLocation: z
    .object({
      address: z.object({
        addressLocality: z.string().nullish(),
        addressRegion: z.string().nullish(),
        addressCountry: z.string().nullish(),
      }),
    })
    .nullish(),
  datePosted: z.string().nullish(),
  validThrough: z.string().nullish(),
  occupationalCategory: z.string().nullish(),
});
const feedSchema = z.object({ jobs: z.array(z.unknown()) });

export function normalizeYubhubJob(
  input: unknown,
  now = new Date(),
): NormalizedJob | null {
  const parsed = jobSchema.safeParse(input);
  if (!parsed.success) return null;
  const job = parsed.data;
  const applyUrl = job["x-apply-url"] ?? job.url;
  if (![applyUrl, job.url].every((url) => /^https?:\/\//i.test(url)))
    return null;
  const expiry = parsePostedDate(job.validThrough ?? undefined);
  if (expiry && expiry <= now) return null;
  const mode = job["x-work-arrangement"]?.toLowerCase();
  const workplaceType =
    mode === "remote"
      ? "remote"
      : mode === "hybrid"
        ? "hybrid"
        : mode === "onsite" || mode === "on-site"
          ? "onsite"
          : job.jobLocationType === "TELECOMMUTE"
            ? "remote"
            : "unknown";
  const address = job.jobLocation?.address;
  const location = [
    address?.addressLocality,
    address?.addressRegion,
    address?.addressCountry,
  ]
    .filter(Boolean)
    .join(", ");
  const seen = new Set<string>();
  const providedSkills: NonNullable<NormalizedJob["providedSkills"]> = [];
  for (const [names, importance] of [
    [job["x-skills-required"] ?? [], "required"],
    [job["x-skills-preferred"] ?? [], "nice_to_have"],
  ] as const) {
    for (const raw of names) {
      const name = normalizeSkillName(raw);
      const slug = skillSlug(name);
      if (!slug || name.length > 120 || seen.has(slug)) continue;
      seen.add(slug);
      providedSkills.push({ name, importance });
    }
  }
  if (!providedSkills.length) return null;
  return {
    source: "yubhub",
    sourceId: job.identifier.value,
    title: job.title,
    company: job.hiringOrganization.name,
    location:
      location.slice(0, 240) ||
      (workplaceType === "remote" ? "Remote" : "Unspecified"),
    isRemote: workplaceType === "remote",
    workplaceType,
    salary: job["x-salary-range"]?.trim() || null,
    description: `${job.title}\n${providedSkills.map((skill) => skill.name).join(", ")}`,
    applyUrl,
    sourceUrl: "https://yubhub.co",
    postedAt: parsePostedDate(job.datePosted ?? undefined),
    tags: job.occupationalCategory ? [job.occupationalCategory] : [],
    providedSkills,
  };
}

export const yubhubSource: JobSource = {
  name: "yubhub",
  async fetchJobs() {
    const jobs: NormalizedJob[] = [];
    for (let offset = 0; offset < categories.length; offset += 4) {
      const batch = categories.slice(offset, offset + 4);
      const feeds = await Promise.all(
        batch.map(async (category) => {
          const response = await fetch(
            `https://feeds.yubhub.co/facet/category/${category}.json`,
            {
              signal: AbortSignal.timeout(12_000),
              cache: "no-store",
            },
          );
          if (!response.ok)
            throw new Error(`YubHub feed returned HTTP ${response.status}.`);
          const feed = feedSchema.safeParse(await response.json());
          if (!feed.success)
            throw new Error("YubHub returned an unexpected response.");
          return feed.data.jobs.slice(0, 15);
        }),
      );
      for (const item of feeds.flat()) {
        const job = normalizeYubhubJob(item);
        if (job) jobs.push(job);
      }
    }
    return { jobs, complete: false };
  },
};
