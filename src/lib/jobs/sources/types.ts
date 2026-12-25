import { z } from "zod";
import { jobSourceSchema } from "@/lib/jobs/source-names";

export const normalizedJobSchema = z.object({
  source: jobSourceSchema,
  sourceId: z.string().min(1),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string(),
  isRemote: z.boolean(),
  workplaceType: z.enum(["remote", "hybrid", "onsite", "unknown"]),
  salary: z.string().nullable(),
  description: z.string(),
  applyUrl: z.string().url(),
  sourceUrl: z.string().url(),
  postedAt: z.date().nullable(),
  tags: z.array(z.string()),
  providedSkills: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        importance: z.enum(["required", "nice_to_have"]),
      }),
    )
    .optional(),
});

export type NormalizedJob = z.infer<typeof normalizedJobSchema>;
export interface FetchedJobs {
  jobs: NormalizedJob[];
  complete: boolean;
}
export interface JobSource {
  readonly name: NormalizedJob["source"];
  fetchJobs(): Promise<FetchedJobs>;
}

export function stripHtml(value: string): string {
  return value
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|br|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();
}

export function parsePostedDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
