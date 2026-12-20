import { normalizeSkillName, skillSlug } from "@/lib/skills/normalize";

export type JobSkillRequirement = {
  name: string;
  importance: "required" | "nice_to_have";
};

export type MatchScore = {
  score: number;
  matched: string[];
  missing: string[];
};

export function scoreJobMatch(
  userSkillNames: readonly string[],
  requirements: readonly JobSkillRequirement[],
): MatchScore | null {
  const userSkills = new Set(userSkillNames.map(skillSlug).filter(Boolean));
  const uniqueRequirements = new Map<string, JobSkillRequirement>();

  for (const requirement of requirements) {
    const name = normalizeSkillName(requirement.name);
    const slug = skillSlug(name);
    if (!slug) continue;
    const existing = uniqueRequirements.get(slug);
    if (!existing || requirement.importance === "required") {
      uniqueRequirements.set(slug, {
        name,
        importance: requirement.importance,
      });
    }
  }

  const required = [...uniqueRequirements.entries()].filter(
    ([, skill]) => skill.importance === "required",
  );
  const niceToHave = [...uniqueRequirements.entries()].filter(
    ([, skill]) => skill.importance === "nice_to_have",
  );
  if (required.length + niceToHave.length === 0) return null;

  const requiredMatches = required.filter(([slug]) => userSkills.has(slug));
  const niceMatches = niceToHave.filter(([slug]) => userSkills.has(slug));
  const requiredOverlap =
    required.length === 0 ? 0 : requiredMatches.length / required.length;
  const niceOverlap = niceMatches.length / Math.max(niceToHave.length, 1);
  const missing = [
    ...required.filter(([slug]) => !userSkills.has(slug)),
    ...niceToHave.filter(([slug]) => !userSkills.has(slug)),
  ];

  return {
    score: Math.round(100 * (0.8 * requiredOverlap + 0.2 * niceOverlap)),
    matched: [...requiredMatches, ...niceMatches].map(
      ([, skill]) => skill.name,
    ),
    missing: missing.map(([, skill]) => skill.name),
  };
}
