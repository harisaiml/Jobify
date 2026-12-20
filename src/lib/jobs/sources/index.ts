import { arbeitnowSource } from "@/lib/jobs/sources/arbeitnow";
import { remotiveSource } from "@/lib/jobs/sources/remotive";

export const jobSources = [remotiveSource, arbeitnowSource] as const;
export { normalizeArbeitnowJob } from "@/lib/jobs/sources/arbeitnow";
export { normalizeRemotiveJob } from "@/lib/jobs/sources/remotive";
export type { JobSource, NormalizedJob } from "@/lib/jobs/sources/types";
