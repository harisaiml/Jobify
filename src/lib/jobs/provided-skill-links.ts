import type { NormalizedJob } from "@/lib/jobs/sources/types";
import { skillSlug } from "@/lib/skills/normalize";

export function providedSkillLinks(
  provided: {
    id: string;
    skills: NonNullable<NormalizedJob["providedSkills"]>;
  }[],
  ids: ReadonlyMap<string, string>,
) {
  return provided.flatMap((item) => {
    const unique = new Map(
      item.skills.map((skill) => [skillSlug(skill.name), skill]),
    );
    return [...unique.entries()].flatMap(([slug, skill]) => {
      const skillId = ids.get(slug);
      return skillId
        ? [{ jobId: item.id, skillId, importance: skill.importance }]
        : [];
    });
  });
}
