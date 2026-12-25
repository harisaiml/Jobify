import { z } from "zod";
import { jobSourceSchema } from "@/lib/jobs/source-names";

export const applicationStatuses = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
  "Closed",
] as const;

const webUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value));
const listingSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(300),
  company: z.string().trim().min(1).max(300),
  applyUrl: webUrl,
  source: jobSourceSchema.optional(),
});

const trackedJobSchema = listingSchema.extend({
  status: z.enum(applicationStatuses),
  savedAt: z.string().datetime(),
});
const trackedJobsSchema = z.array(trackedJobSchema).max(100);

export type TrackedListing = z.infer<typeof listingSchema>;
export type TrackedJob = z.infer<typeof trackedJobSchema>;
export type ApplicationStatus = TrackedJob["status"];

const storageKey = "jobify.job-tracker.v1";
const changeEvent = "jobify-job-tracker-changed";

export function readTrackedJobs(raw: string): TrackedJob[] {
  try {
    const parsed = trackedJobsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function getTrackerSnapshot(): string {
  try {
    return window.localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

export function subscribeToTracker(listener: () => void): () => void {
  window.addEventListener("storage", listener);
  window.addEventListener(changeEvent, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(changeEvent, listener);
  };
}

export function writeTrackedJobs(jobs: TrackedJob[]): void {
  const checked = trackedJobsSchema.parse(jobs);
  window.localStorage.setItem(storageKey, JSON.stringify(checked));
  window.dispatchEvent(new Event(changeEvent));
}

export function bookmarkListing(listing: TrackedListing): void {
  const jobs = readTrackedJobs(getTrackerSnapshot());
  if (jobs.some((job) => job.id === listing.id)) return;
  if (jobs.length >= 100)
    throw new Error("Your tracker is full. Remove a role first.");
  writeTrackedJobs([
    { ...listing, status: "Saved", savedAt: new Date().toISOString() },
    ...jobs,
  ]);
}
