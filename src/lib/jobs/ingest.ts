import { createHash } from "node:crypto";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  notInArray,
  sql,
} from "drizzle-orm";
import { db } from "@/lib/db/client";
import { jobSkills, jobs, skills } from "@/lib/db/schema";
import { extractJobSkills } from "@/lib/jobs/extract-skills";
import { providedSkillLinks } from "@/lib/jobs/provided-skill-links";
import { jobSources } from "@/lib/jobs/sources";
import {
  normalizedJobSchema,
  type JobSource,
  type NormalizedJob,
} from "@/lib/jobs/sources/types";
import { normalizeSkillName, skillSlug } from "@/lib/skills/normalize";

const UPSERT_BATCH_SIZE = 150;
const MAX_SKILL_EXTRACTIONS_PER_RUN = 15;
const EXTRACTION_CONCURRENCY = 3;
const SKILL_BATCH_SIZE = 500;
type JobTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function contentHash(job: NormalizedJob): string {
  return createHash("sha256")
    .update(
      [
        job.title,
        job.company,
        job.location,
        job.workplaceType,
        job.description,
        job.tags.join("\n"),
        ...(job.providedSkills
          ? [JSON.stringify(job.providedSkills), job.applyUrl, job.salary ?? ""]
          : []),
      ].join("\n\n"),
      "utf8",
    )
    .digest("hex");
}

function uniqueValidJobs(
  source: JobSource["name"],
  input: unknown[],
): NormalizedJob[] {
  const unique = new Map<string, NormalizedJob>();
  for (const item of input) {
    const parsed = normalizedJobSchema.safeParse(item);
    if (!parsed.success || parsed.data.source !== source) continue;
    unique.set(parsed.data.sourceId, parsed.data);
  }
  return [...unique.values()];
}

async function persistSourceJobs(
  source: JobSource["name"],
  fetched: NormalizedJob[],
  complete: boolean,
): Promise<number> {
  const jobsForSource = uniqueValidJobs(source, fetched);
  if (jobsForSource.length === 0) return 0;

  const sourceIds = jobsForSource.map((job) => job.sourceId);
  const knownJobs = await db
    .select({
      id: jobs.id,
      sourceId: jobs.sourceId,
      contentHash: jobs.contentHash,
      skillsExtractedAt: jobs.skillsExtractedAt,
    })
    .from(jobs)
    .where(and(eq(jobs.source, source), inArray(jobs.sourceId, sourceIds)));
  const knownHashById = new Map(
    knownJobs.map((job) => [job.sourceId, job.contentHash]),
  );
  const changedJobs = jobsForSource.filter(
    (job) => knownHashById.get(job.sourceId) !== contentHash(job),
  );
  const unchangedIds = jobsForSource
    .filter((job) => knownHashById.get(job.sourceId) === contentHash(job))
    .map((job) => job.sourceId);
  const seenAt = new Date();
  const provided: {
    id: string;
    skills: NonNullable<NormalizedJob["providedSkills"]>;
  }[] = [];
  const jobsBySourceId = new Map(
    jobsForSource.map((job) => [job.sourceId, job]),
  );
  for (const row of knownJobs) {
    const job = jobsBySourceId.get(row.sourceId);
    if (
      !row.skillsExtractedAt &&
      job?.providedSkills?.length &&
      row.contentHash === contentHash(job)
    ) {
      provided.push({ id: row.id, skills: job.providedSkills });
    }
  }

  await db.transaction(async (tx) => {
    for (
      let offset = 0;
      offset < changedJobs.length;
      offset += UPSERT_BATCH_SIZE
    ) {
      const batch = changedJobs.slice(offset, offset + UPSERT_BATCH_SIZE);
      const upserted = await tx
        .insert(jobs)
        .values(
          batch.map((job) => ({
            source,
            sourceId: job.sourceId,
            title: job.title,
            company: job.company,
            location: job.location,
            isRemote: job.isRemote,
            workplaceType: job.workplaceType,
            salary: job.salary,
            description: job.description,
            applyUrl: job.applyUrl,
            sourceUrl: job.sourceUrl,
            postedAt: job.postedAt,
            contentHash: contentHash(job),
            tags: job.tags,
            lastSeenAt: seenAt,
            active: true,
            skillsExtractedAt: null,
          })),
        )
        .onConflictDoUpdate({
          target: [jobs.source, jobs.sourceId],
          set: {
            title: sql`excluded.title`,
            company: sql`excluded.company`,
            location: sql`excluded.location`,
            isRemote: sql`excluded.is_remote`,
            workplaceType: sql`excluded.workplace_type`,
            salary: sql`excluded.salary`,
            description: sql`excluded.description`,
            applyUrl: sql`excluded.apply_url`,
            sourceUrl: sql`excluded.source_url`,
            postedAt: sql`excluded.posted_at`,
            contentHash: sql`excluded.content_hash`,
            tags: sql`excluded.tags`,
            lastSeenAt: seenAt,
            active: true,
            skillsExtractedAt: null,
          },
        })
        .returning({ id: jobs.id, sourceId: jobs.sourceId });

      const bySourceId = new Map(batch.map((job) => [job.sourceId, job]));
      for (const row of upserted) {
        const skills = bySourceId.get(row.sourceId)?.providedSkills;
        if (skills?.length) provided.push({ id: row.id, skills });
      }

      if (upserted.length > 0) {
        await tx.delete(jobSkills).where(
          inArray(
            jobSkills.jobId,
            upserted.map((job) => job.id),
          ),
        );
      }
    }

    if (unchangedIds.length > 0) {
      await tx
        .update(jobs)
        .set({ lastSeenAt: seenAt, active: true })
        .where(
          and(eq(jobs.source, source), inArray(jobs.sourceId, unchangedIds)),
        );
    }

    // Only a complete non-empty feed can identify stale listings safely.
    if (complete) {
      await tx
        .update(jobs)
        .set({ active: false })
        .where(
          and(eq(jobs.source, source), notInArray(jobs.sourceId, sourceIds)),
        );
    } else if (source === "jobicy" || source === "yubhub") {
      const cutoff = new Date(seenAt.getTime() - 14 * 24 * 60 * 60 * 1000);
      await tx
        .update(jobs)
        .set({ active: false })
        .where(and(eq(jobs.source, source), lt(jobs.lastSeenAt, cutoff)));
    }
    await storeProvidedSkills(tx, provided);
  });

  return changedJobs.length;
}

async function storeProvidedSkills(
  tx: JobTransaction,
  provided: {
    id: string;
    skills: NonNullable<NormalizedJob["providedSkills"]>;
  }[],
): Promise<void> {
  if (!provided.length) return;
  const bySlug = new Map<string, { name: string }>();
  for (const item of provided) {
    for (const skill of item.skills) {
      const slug = skillSlug(skill.name);
      if (slug) bySlug.set(slug, skill);
    }
  }
  const entries = [...bySlug.entries()];
  const ids = new Map<string, string>();
  for (let offset = 0; offset < entries.length; offset += SKILL_BATCH_SIZE) {
    const batch = entries.slice(offset, offset + SKILL_BATCH_SIZE);
    await tx
      .insert(skills)
      .values(
        batch.map(([slug, skill]) => ({
          slug,
          label: normalizeSkillName(skill.name),
          category: "unknown",
          aliases: [],
        })),
      )
      .onConflictDoNothing({ target: skills.slug });
    const rows = await tx
      .select({ id: skills.id, slug: skills.slug })
      .from(skills)
      .where(
        inArray(
          skills.slug,
          batch.map(([slug]) => slug),
        ),
      );
    for (const row of rows) ids.set(row.slug, row.id);
  }
  const links = providedSkillLinks(provided, ids);
  for (let offset = 0; offset < links.length; offset += SKILL_BATCH_SIZE) {
    await tx
      .insert(jobSkills)
      .values(links.slice(offset, offset + SKILL_BATCH_SIZE))
      .onConflictDoNothing();
  }
  await tx
    .update(jobs)
    .set({ skillsExtractedAt: new Date() })
    .where(
      inArray(
        jobs.id,
        provided.map((item) => item.id),
      ),
    );
}

async function storeExtractedSkills(
  jobId: string,
  extracted: Awaited<ReturnType<typeof extractJobSkills>>,
): Promise<void> {
  const unique = new Map(
    extracted.map((skill) => [skillSlug(skill.name), skill]),
  );
  const values = [...unique.entries()]
    .filter(([slug]) => slug)
    .map(([slug, skill]) => ({
      slug,
      label: normalizeSkillName(skill.name),
      category: "unknown",
      aliases: [] as string[],
    }));

  await db.transaction(async (tx) => {
    if (values.length > 0) {
      await tx
        .insert(skills)
        .values(values)
        .onConflictDoNothing({ target: skills.slug });
      const storedSkills = await tx
        .select({ id: skills.id, slug: skills.slug })
        .from(skills)
        .where(
          inArray(
            skills.slug,
            values.map((skill) => skill.slug),
          ),
        );
      const idBySlug = new Map(
        storedSkills.map((skill) => [skill.slug, skill.id]),
      );
      const links = [...unique.entries()].flatMap(([slug, skill]) => {
        const skillId = idBySlug.get(slug);
        return skillId
          ? [{ jobId, skillId, importance: skill.importance }]
          : [];
      });
      if (links.length > 0) await tx.insert(jobSkills).values(links);
    }
    await tx
      .update(jobs)
      .set({ skillsExtractedAt: new Date() })
      .where(eq(jobs.id, jobId));
  });
}

async function extractPendingSkills(): Promise<{
  completed: number;
  failed: number;
}> {
  const pending = await db
    .select({ id: jobs.id, description: jobs.description })
    .from(jobs)
    .where(and(eq(jobs.active, true), isNull(jobs.skillsExtractedAt)))
    .orderBy(desc(jobs.postedAt), desc(jobs.lastSeenAt), asc(jobs.id))
    .limit(MAX_SKILL_EXTRACTIONS_PER_RUN);
  let completed = 0;
  let failed = 0;

  for (
    let offset = 0;
    offset < pending.length;
    offset += EXTRACTION_CONCURRENCY
  ) {
    const batch = pending.slice(offset, offset + EXTRACTION_CONCURRENCY);
    const results = await Promise.allSettled(
      batch.map(async (job) => {
        const extracted = await extractJobSkills(job.description);
        await storeExtractedSkills(job.id, extracted);
      }),
    );
    for (const result of results) {
      if (result.status === "fulfilled") completed += 1;
      else failed += 1;
    }
  }
  return { completed, failed };
}

export interface JobIngestionResult {
  sources: Record<
    string,
    { received: number; changed: number; complete: boolean; failed: boolean }
  >;
  skillExtractions: { completed: number; failed: number; pending: number };
}

export async function ingestJobs(
  options: { extractSkills?: boolean } = {},
): Promise<JobIngestionResult> {
  const sourceResults: JobIngestionResult["sources"] = {};
  const settled = await Promise.allSettled(
    jobSources.map(async (source) => ({
      source,
      fetched: await source.fetchJobs(),
    })),
  );
  let fetchedSourceCount = 0;

  for (const result of settled) {
    if (result.status === "rejected") continue;
    const { source, fetched } = result.value;
    fetchedSourceCount += 1;
    const changed = await persistSourceJobs(
      source.name,
      fetched.jobs,
      fetched.complete,
    );
    sourceResults[source.name] = {
      received: fetched.jobs.length,
      changed,
      complete: fetched.complete,
      failed: false,
    };
  }

  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    if (result?.status !== "rejected") continue;
    const name = jobSources[index]?.name ?? `source-${index + 1}`;
    sourceResults[name] = {
      received: 0,
      changed: 0,
      complete: false,
      failed: true,
    };
  }

  if (fetchedSourceCount === 0)
    throw new Error("All job sources failed to refresh.");
  const extractionResult =
    options.extractSkills === false
      ? { completed: 0, failed: 0 }
      : await extractPendingSkills();
  const [pendingSkills] = await db
    .select({ value: count() })
    .from(jobs)
    .where(and(eq(jobs.active, true), isNull(jobs.skillsExtractedAt)));
  const skillExtractions = {
    ...extractionResult,
    pending: pendingSkills?.value ?? 0,
  };
  return { sources: sourceResults, skillExtractions };
}
