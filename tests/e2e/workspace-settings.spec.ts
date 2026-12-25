import { expect, test } from "@playwright/test";

test("workspace preferences persist in this browser", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /profile & settings/i }).click();
  await page.getByLabel("DISPLAY NAME").fill("Alex");
  await page.getByLabel("COLOR PALETTE").selectOption("rose");
  await page.getByRole("button", { name: "SAVE CHANGES" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Workspace preferences saved" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("DISPLAY NAME")).toHaveValue("Alex");
  await expect(page.locator("main")).toHaveAttribute(
    "data-workspace-theme",
    "rose",
  );
  await page.getByRole("button", { name: "RESET DRAFT" }).click();
  await page.getByRole("button", { name: "SAVE CHANGES" }).click();
  await expect(page.locator("main")).toHaveAttribute(
    "data-workspace-theme",
    "classic",
  );
});

test("add, reopen and remove a resume in the current session", async ({
  page,
}) => {
  let uploads = 0;
  await page.route("**/api/resume", (route) => {
    uploads += 1;
    return route.fulfill({
      json: {
        resumeId:
          uploads === 1
            ? "4caa19f0-234c-4e19-896a-77633a110c1b"
            : "5caa19f0-234c-4e19-896a-77633a110c1b",
        profile: {
          name: uploads === 1 ? "Mila Novak" : "Alex Morgan",
          headline: "Designer",
          skills: [{ name: "Design", evidence: "Project experience" }],
        },
      },
    });
  });
  await page.route("**/api/resume/*", (route) =>
    route.fulfill({ json: { deleted: true } }),
  );
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/");
  await page.getByRole("button", { name: /paste text/i }).click();
  await page.getByLabel(/paste your resume/i).fill("Mila design experience");
  await page.getByRole("button", { name: /extract my skills/i }).click();
  await page.getByRole("button", { name: /add resume/i }).click();
  await page.getByLabel(/paste your resume/i).fill("Alex design experience");
  await page.getByRole("button", { name: /extract my skills/i }).click();
  const workspace = page.getByRole("region", { name: "Profile & settings" });
  await expect(workspace.getByText("Mila Novak")).toBeVisible();
  await expect(workspace.getByText("Alex Morgan")).toBeVisible();
  const mila = workspace
    .getByRole("listitem")
    .filter({ hasText: "Mila Novak" });
  await mila.getByRole("button", { name: "OPEN" }).click();
  await expect(page.getByRole("heading", { name: "Mila Novak" })).toBeVisible();
  await mila.getByRole("button", { name: "DELETE" }).click();
  await expect(workspace.getByText("Mila Novak")).toHaveCount(0);
});
