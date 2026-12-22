import { describe, expect, it } from "vitest";
import { z } from "zod";
import { scoreJobMatch } from "@/lib/match/score";
import milaJobs from "../../fixtures/mila-jobs.json";

const milaSkills = ["Python", "SQL", "PyTorch", "RAG"];

describe("sample Mila Novak match acceptance", () => {
  const remoteJobs = z
    .array(
      z.object({
        title: z.string(),
        requirements: z.array(
          z.object({
            name: z.string(),
            importance: z.enum(["required", "nice_to_have"]),
          }),
        ),
      }),
    )
    .parse(milaJobs);

  it("ranks ML Engineer first and returns matched and missing skills", () => {
    const results = remoteJobs
      .map((job) => ({
        title: job.title,
        match: scoreJobMatch(milaSkills, job.requirements),
      }))
      .filter(
        (job): job is typeof job & { match: NonNullable<typeof job.match> } =>
          job.match !== null,
      )
      .sort((a, b) => b.match.score - a.match.score);

    expect(results).toHaveLength(3);
    expect(results[0]?.title).toBe("ML Engineer");
    expect(results[0]?.match.matched).toEqual([
      "Python",
      "PyTorch",
      "SQL",
      "RAG",
    ]);
    expect(results[0]?.match.missing).toContain("Kubernetes");
    expect(results[1]?.match.missing).toContain("Tableau");
    expect(results[2]?.match.missing).toContain("Docker");
  });
});
