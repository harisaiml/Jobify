import { z } from "zod";

export const jobSourceNames = [
  "remotive",
  "arbeitnow",
  "jobicy",
  "yubhub",
] as const;
export const jobSourceSchema = z.enum(jobSourceNames);
export type JobSourceName = (typeof jobSourceNames)[number];

export const jobSourceLabels: Record<JobSourceName, string> = {
  remotive: "Remotive",
  arbeitnow: "Arbeitnow",
  jobicy: "Jobicy",
  yubhub: "YubHub",
};
