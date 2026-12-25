import { and, desc, eq, gt, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import {
  jobSkills,
  jobs,
  resumeSkills,
  resumes,
  skills,
} from "@/lib/db/schema";
import { scoreJobMatch, type JobSkillRequirement } from "@/lib/match/score";
import type { JobSourceName } from "@/lib/jobs/source-names";
import { requestClientKey } from "@/lib/resume/request";
import { takeMatchRequest } from "@/lib/resume/rate-limit";
import { normalizeSkillName, skillSlug } from "@/lib/skills/normalize";

const matchRequestSchema = z
  .object({
    resumeId: z.string().uuid().optional(),
    skills: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
    remoteOnly: z.boolean().default(false),
    minScore: z.number().int().min(0).max(100).default(0),
    limit: z.number().int().min(1).max(100).default(20),
    cursor: z
      .string()
      .regex(/^\d{1,7}$/)
      .optional(),
  })
  .refine((input) => Boolean(input.resumeId) !== Boolean(input.skills), {
    message: "Provide either a saved resume ID or a list of skills.",
  });

type JobRow = {
  id: string;
  source: JobSourceName;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  workplaceType: "remote" | "hybrid" | "onsite" | "unknown";
  salary: string | null;
  applyUrl: string;
  sourceUrl: string;
  postedAt: Date | null;
  requirements: JobSkillRequirement[];
};

function canonicalUserSkills(input: readonly string[]): string[] {
  return [
    ...new Set(
      input.map((name) => skillSlug(normalizeSkillName(name))).filter(Boolean),
    ),
  ];
}

export async function POST(request: Request): Promise<Response> {
  const rateLimit = await takeMatchRequest(requestClientKey(request.headers));
  if (!rateLimit.available) {
    return Response.json(
      { error: "Job search is temporarily unavailable. Try again later." },
      { status: 503 },
    );
  }
  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Too many match requests. Wait a few minutes and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }
  if (Number(request.headers.get("content-length") ?? 0) > 16_384) {
    return Response.json(
      { error: "The match request is too large." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Send valid JSON to find matching jobs." },
      { status: 400 },
    );
  }
  const parsed = matchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Choose one saved resume or provide between 1 and 100 skills." },
      { status: 400 },
    );
  }

  try {
    let userSkillNames: string[];
    if (parsed.data.resumeId) {
      const [resume] = await db
        .select({ id: resumes.id })
        .from(resumes)
        .where(
          and(
            eq(resumes.id, parsed.data.resumeId),
            gt(resumes.expiresAt, new Date()),
          ),
        )
        .limit(1);
      if (!resume)
        return Response.json(
          {
            error:
              "That saved resume is unavailable. Upload it again to continue.",
          },
          { status: 404 },
        );

      const linkedSkills = await db
        .select({ name: skills.label })
        .from(resumeSkills)
        .innerJoin(skills, eq(resumeSkills.skillId, skills.id))
        .where(eq(resumeSkills.resumeId, resume.id));
      userSkillNames = linkedSkills.map((skill) => skill.name);
    } else {
      userSkillNames = parsed.data.skills ?? [];
    }

    if (canonicalUserSkills(userSkillNames).length === 0) {
      return Response.json(
        { error: "Add at least one skill before searching for jobs." },
        { status: 400 },
      );
    }

    const conditions = [
      eq(jobs.active, true),
      isNotNull(jobs.skillsExtractedAt),
    ];
    if (parsed.data.remoteOnly) conditions.push(eq(jobs.isRemote, true));
    const rows = await db
      .select({
        jobId: jobs.id,
        source: jobs.source,
        title: jobs.title,
        company: jobs.company,
        location: jobs.location,
        isRemote: jobs.isRemote,
        workplaceType: jobs.workplaceType,
        salary: jobs.salary,
        applyUrl: jobs.applyUrl,
        sourceUrl: jobs.sourceUrl,
        postedAt: jobs.postedAt,
        skillName: skills.label,
        importance: jobSkills.importance,
      })
      .from(jobs)
      .innerJoin(jobSkills, eq(jobSkills.jobId, jobs.id))
      .innerJoin(skills, eq(jobSkills.skillId, skills.id))
      .where(and(...conditions))
      .orderBy(desc(jobs.postedAt), desc(jobs.lastSeenAt));

    const groupedJobs = new Map<string, JobRow>();
    for (const row of rows) {
      let job = groupedJobs.get(row.jobId);
      if (!job) {
        job = {
          id: row.jobId,
          source: row.source,
          title: row.title,
          company: row.company,
          location: row.location,
          isRemote: row.isRemote,
          workplaceType: row.workplaceType,
          salary: row.salary,
          applyUrl: row.applyUrl,
          sourceUrl: row.sourceUrl,
          postedAt: row.postedAt,
          requirements: [],
        };
        groupedJobs.set(row.jobId, job);
      }
      job.requirements.push({
        name: row.skillName,
        importance: row.importance,
      });
    }

    const ranked = [...groupedJobs.values()]
      .flatMap((job) => {
        const match = scoreJobMatch(userSkillNames, job.requirements);
        if (!match || match.score < parsed.data.minScore) return [];
        return [
          {
            job: {
              id: job.id,
              source: job.source,
              title: job.title,
              company: job.company,
              location: job.location,
              isRemote: job.isRemote,
              workplaceType: job.workplaceType,
              salary: job.salary,
              applyUrl: job.applyUrl,
              sourceUrl: job.sourceUrl,
              postedAt: job.postedAt,
            },
            ...match,
          },
        ];
      })
      .sort((left, right) => {
        const scoreDifference = right.score - left.score;
        if (scoreDifference !== 0) return scoreDifference;
        const dateDifference =
          (right.job.postedAt?.getTime() ?? 0) -
          (left.job.postedAt?.getTime() ?? 0);
        return dateDifference || left.job.id.localeCompare(right.job.id);
      });

    const offset = Number(parsed.data.cursor ?? 0);
    const page = ranked.slice(offset, offset + parsed.data.limit);
    const nextOffset = offset + page.length;
    const missingFrequency = new Map<string, { name: string; count: number }>();
    for (const result of ranked.slice(0, 20)) {
      for (const name of result.missing) {
        const slug = skillSlug(name);
        const existing = missingFrequency.get(slug);
        missingFrequency.set(slug, { name, count: (existing?.count ?? 0) + 1 });
      }
    }
    const topMissingSkills = [...missingFrequency.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );

    return Response.json({
      jobs: page,
      total: ranked.length,
      topMissingSkills,
      nextCursor: nextOffset < ranked.length ? String(nextOffset) : null,
    });
  } catch (error) {
    console.error("[match] ranking failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      code:
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : undefined,
    });
    return Response.json(
      { error: "We couldn’t find matching jobs right now. Please try again." },
      { status: 503 },
    );
  }
}
