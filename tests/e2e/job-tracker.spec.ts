import { expect, test } from "@playwright/test";

test("bookmark a role and update its status after reload", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.route("**/api/resume", (route) =>
    route.fulfill({
      json: {
        resumeId: "4caa19f0-234c-4e19-896a-77633a110c1b",
        profile: {
          name: "Mila Novak",
          headline: "Data engineer",
          skills: [{ name: "Python", evidence: "Project experience" }],
        },
      },
    }),
  );
  await page.route("**/api/match", (route) =>
    route.fulfill({
      json: {
        jobs: [
          {
            job: {
              id: "7fc08242-6344-4865-8135-8a6a38bf19a0",
              source: "remotive",
              title: "Data Engineer",
              company: "Sample Labs",
              location: "Remote",
              isRemote: true,
              workplaceType: "remote",
              salary: null,
              applyUrl: "https://jobs.example/apply",
              sourceUrl: "https://jobs.example/listing",
              postedAt: null,
            },
            score: 100,
            matched: ["Python"],
            missing: [],
          },
        ],
        total: 1,
        topMissingSkills: [],
        nextCursor: null,
      },
    }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: /paste text/i }).click();
  await page.getByLabel(/paste your resume/i).fill("Python data engineer");
  await page.getByRole("button", { name: /extract my skills/i }).click();
  await page.getByRole("button", { name: /find matching jobs/i }).click();
  await page.getByRole("button", { name: /search jobs/i }).click();
  await page.getByRole("button", { name: /save role/i }).click();
  const tracker = page.getByRole("region", { name: "Application tracker" });
  await tracker.getByLabel("Status").selectOption("Interview");
  await page.reload();
  await expect(
    tracker.getByRole("heading", { name: "Data Engineer" }),
  ).toBeVisible();
  await expect(tracker.getByLabel("Status")).toHaveValue("Interview");
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(
    await page.locator("body").evaluate((body) => body.scrollWidth),
  ).toBeLessThanOrEqual(1440);
  await tracker.getByRole("button", { name: /remove data engineer/i }).click();
  await expect(tracker.getByText(/no saved roles yet/i)).toBeVisible();
});
