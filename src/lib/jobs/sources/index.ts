import { arbeitnowSource } from "@/lib/jobs/sources/arbeitnow";
import { remotiveSource } from "@/lib/jobs/sources/remotive";
import { jobicySource } from "@/lib/jobs/sources/jobicy";
import { yubhubSource } from "@/lib/jobs/sources/yubhub";

export const jobSources = [
  remotiveSource,
  arbeitnowSource,
  jobicySource,
  yubhubSource,
] as const;
export { normalizeArbeitnowJob } from "@/lib/jobs/sources/arbeitnow";
export { normalizeRemotiveJob } from "@/lib/jobs/sources/remotive";
export type { JobSource, NormalizedJob } from "@/lib/jobs/sources/types";
