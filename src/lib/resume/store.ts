import { createHash } from "node:crypto";
import { and, eq, inArray, gt, lt } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  rateLimitWindows,
  resumes,
  resumeSkills,
  skills,
} from "@/lib/db/schema";
import {
  decryptResumePayload,
  encryptResumePayload,
} from "@/lib/resume/encryption";
import type { ResumeProfile } from "@/lib/resume/extract";
import { normalizeSkillName, skillSlug } from "@/lib/skills/normalize";
import { rateLimitRetentionCutoff } from "@/lib/resume/rate-limit-core";
import { z } from "zod";

const STORED_RESUME_DAYS = 30;
const skillInputSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1).max(120),
      evidence: z.string().max(500).default(""),
    }),
  )
  .max(100);
const storedPayloadSchema = z.object({
  rawText: z.string().max(100_000),
  profile: z.object({
    name: z.string(),
    headline: z.string(),
    skills: skillInputSchema,
  }),
});

export class ResumeStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResumeStoreError";
  }
}

export function hashResumeText(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function canonicalSkills(input: unknown): ResumeProfile["skills"] {
  const parsed = skillInputSchema.safeParse(input);
  if (!parsed.success)
    throw new ResumeStoreError(
      "Keep each skill under 120 characters and use up to 100 skills.",
    );
  const seen = new Set<string>();
  return parsed.data.flatMap((skill) => {
    const name = normalizeSkillName(skill.name);
    const key = skillSlug(name);
    if (!name || !key || seen.has(key)) return [];
    seen.add(key);
    return [{ ...skill, name }];
  });
}

async function replaceSkillLinks(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  resumeId: string,
  nextSkills: ResumeProfile["skills"],
): Promise<void> {
  await tx.delete(resumeSkills).where(eq(resumeSkills.resumeId, resumeId));
  if (nextSkills.length === 0) return;

  const values = nextSkills.map((skill) => ({
    slug: skillSlug(skill.name),
    label: skill.name,
    category: "unknown",
    aliases: [],
  }));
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
  const idBySlug = new Map(storedSkills.map((skill) => [skill.slug, skill.id]));
  await tx.insert(resumeSkills).values(
    nextSkills.flatMap((skill) => {
      const skillId = idBySlug.get(skillSlug(skill.name));
      const source =
        skill.evidence === "Added by you"
          ? ("user_added" as const)
          : ("extracted" as const);
      return skillId ? [{ resumeId, skillId, source }] : [];
    }),
  );
}

export async function createStoredResume(
  rawText: string,
  profile: ResumeProfile,
): Promise<{ id: string; expiresAt: Date }> {
  const normalizedProfile = {
    ...profile,
    skills: canonicalSkills(profile.skills),
  };
  const expiresAt = new Date(
    Date.now() + STORED_RESUME_DAYS * 24 * 60 * 60 * 1000,
  );
  const encryptedPayload = encryptResumePayload(
    JSON.stringify({ rawText, profile: normalizedProfile }),
  );
  const fileHash = hashResumeText(rawText);

  return db.transaction(async (tx) => {
    const [resume] = await tx
      .insert(resumes)
      .values({ encryptedPayload, fileHash, expiresAt })
      .returning({
        id: resumes.id,
        expiresAt: resumes.expiresAt,
      });
    if (!resume) throw new ResumeStoreError("The resume could not be saved.");
    await replaceSkillLinks(tx, resume.id, normalizedProfile.skills);
    return resume;
  });
}

export async function updateStoredResumeSkills(
  resumeId: string,
  skillsInput: unknown,
): Promise<ResumeProfile | null> {
  const nextSkills = canonicalSkills(skillsInput);
  return db.transaction(async (tx) => {
    const [resume] = await tx
      .select({ encryptedPayload: resumes.encryptedPayload })
      .from(resumes)
      .where(and(eq(resumes.id, resumeId), gt(resumes.expiresAt, new Date())))
      .limit(1);
    if (!resume) return null;

    let stored: z.infer<typeof storedPayloadSchema>;
    try {
      stored = storedPayloadSchema.parse(
        JSON.parse(decryptResumePayload(resume.encryptedPayload)),
      );
    } catch {
      throw new ResumeStoreError(
        "The saved resume could not be read. Delete it and upload the resume again.",
      );
    }
    const profile = { ...stored.profile, skills: nextSkills };
    await replaceSkillLinks(tx, resumeId, nextSkills);
    await tx
      .update(resumes)
      .set({
        encryptedPayload: encryptResumePayload(
          JSON.stringify({ rawText: stored.rawText, profile }),
        ),
      })
      .where(eq(resumes.id, resumeId));
    return profile;
  });
}

export async function deleteStoredResume(resumeId: string): Promise<boolean> {
  const removed = await db
    .delete(resumes)
    .where(eq(resumes.id, resumeId))
    .returning({ id: resumes.id });
  return removed.length > 0;
}

export async function cleanupExpiredResumeData(
  now = new Date(),
): Promise<{ resumesDeleted: number; rateLimitWindowsDeleted: number }> {
  const staleLimitCutoff = rateLimitRetentionCutoff(now);
  const expiredResumes = await db
    .delete(resumes)
    .where(lt(resumes.expiresAt, now))
    .returning({ id: resumes.id });
  const staleLimitWindows = await db
    .delete(rateLimitWindows)
    .where(lt(rateLimitWindows.windowStartedAt, staleLimitCutoff))
    .returning({ key: rateLimitWindows.key });
  return {
    resumesDeleted: expiredResumes.length,
    rateLimitWindowsDeleted: staleLimitWindows.length,
  };
}
