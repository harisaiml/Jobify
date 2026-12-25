import { expect, it } from "vitest";
import { providedSkillLinks } from "@/lib/jobs/provided-skill-links";
import { skillSlug } from "@/lib/skills/normalize";

it("links each supplied skill once per job and skips missing skills", () => {
  const ids = new Map([[skillSlug("Project management"), "skill-1"]]);
  const links = providedSkillLinks(
    [
      {
        id: "job-1",
        skills: [
          { name: "Project management", importance: "required" },
          { name: "Project management", importance: "required" },
          { name: "Budgeting", importance: "nice_to_have" },
        ],
      },
      {
        id: "job-2",
        skills: [{ name: "Project management", importance: "nice_to_have" }],
      },
    ],
    ids,
  );
  expect(links).toEqual([
    { jobId: "job-1", skillId: "skill-1", importance: "required" },
    { jobId: "job-2", skillId: "skill-1", importance: "nice_to_have" },
  ]);
});
