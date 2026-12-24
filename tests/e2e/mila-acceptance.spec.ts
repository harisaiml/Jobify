import { expect, test } from "@playwright/test";

test("Mila sees three ranked remote roles with correct skill gaps", async ({ page }) => {
  await page.route("**/api/resume", (route) =>
    route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        resumeId: "4caa19f0-234c-4e19-896a-77633a110c1b",
        expiresAt: "2027-01-18T00:00:00.000Z",
        profile: {
          name: "Mila Novak",
          headline: "Machine learning engineer",
          skills: ["Python", "SQL", "PyTorch", "RAG"].map((name) => ({
            name,
            evidence: "Synthetic acceptance fixture",
          })),
        },
      }),
    }),
  );

  const listing = (
    id: string,
    title: string,
    company: string,
    source: "remotive" | "arbeitnow",
    score: number,
    matched: string[],
    missing: string[],
  ) => ({
    job: {
      id,
      source,
      title,
      company,
      location: "Remote",
      isRemote: true,
      workplaceType: "remote",
      salary: null,
      applyUrl: "https://jobs.example/" + id,
      sourceUrl: "https://source.example/" + id,
      postedAt: "2026-12-18T00:00:00.000Z",
    },
    score,
    matched,
    missing,
  });

  await page.route("**/api/match", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        jobs: [
          listing(
            "7fc08242-6344-4865-8135-8a6a38bf19a0",
            "ML Engineer",
            "Northstar Labs",
            "remotive",
            90,
            ["Python", "PyTorch", "SQL", "RAG"],
            ["Kubernetes"],
          ),
          listing(
            "a9f3fc1a-a710-4e9b-a64f-f54ff07c3c09",
            "Data Analyst",
            "Fieldnote",
            "arbeitnow",
            53,
            ["Python", "SQL"],
            ["Tableau", "Excel"],
          ),
          listing(
            "b090ef08-4717-46f1-968a-7f2b81f1e976",
            "Backend Engineer",
            "Signal Works",
            "remotive",
            27,
            ["Python"],
            ["PostgreSQL", "Docker"],
          ),
        ],
        total: 3,
        topMissingSkills: [
          { name: "Kubernetes", count: 1 },
          { name: "Tableau", count: 1 },
          { name: "Excel", count: 1 },
          { name: "PostgreSQL", count: 1 },
          { name: "Docker", count: 1 },
        ],
        nextCursor: null,
      }),
    }),
  );

  await page.goto("/");
  await page.locator("#resume-file").setInputFiles({
    name: "mila-resume.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-synthetic-acceptance"),
  });
  await page.getByRole("button", { name: /extract my skills/i }).click();
  await expect(page.getByRole("heading", { name: "Mila Novak" })).toBeVisible();
  await page.getByRole("button", { name: /find matching jobs/i }).click();
  await page.getByRole("button", { name: /search jobs/i }).click();

  const cards = page.locator(".job-card");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0).locator("h3")).toHaveText("ML Engineer");
  await expect(cards.nth(1).locator("h3")).toHaveText("Data Analyst");
  await expect(cards.nth(2).locator("h3")).toHaveText("Backend Engineer");

  await expect(cards.nth(0).locator(".job-skill-group").nth(0)).toContainText("Python");
  await expect(cards.nth(0).locator(".job-skill-group").nth(0)).toContainText("PyTorch");
  await expect(cards.nth(0).locator(".job-skill-group").nth(1)).toContainText("Kubernetes");
  await expect(cards.nth(1).locator(".job-skill-group").nth(1)).toContainText("Tableau");
  await expect(cards.nth(1).locator(".job-skill-group").nth(1)).toContainText("Excel");
  await expect(cards.nth(2).locator(".job-skill-group").nth(1)).toContainText("PostgreSQL");
  await expect(cards.nth(2).locator(".job-skill-group").nth(1)).toContainText("Docker");
  await expect(page.locator(".learn-panel")).toContainText("Kubernetes");
  await expect(page.locator(".learn-panel")).toContainText("Tableau");
  await expect(page.locator(".learn-panel")).toContainText("Docker");
});
