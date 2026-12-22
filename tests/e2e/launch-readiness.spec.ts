import { expect, test } from "@playwright/test";

test("public HTML contains unique title, description, and canonical tags", async ({
  request,
}) => {
  const pages = ["/", "/privacy", "/terms"];
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const path of pages) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
    const description = html.match(
      /<meta name="description" content="([^"]+)"/i,
    )?.[1];
    expect(title, `${path} should have a title`).toBeTruthy();
    expect(description?.length ?? 0).toBeGreaterThan(20);
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:description"');
    expect(html).toContain('property="og:url"');
    titles.add(title ?? "");
    descriptions.add(description ?? "");
  }

  expect(titles.size).toBe(pages.length);
  expect(descriptions.size).toBe(pages.length);
});

test("unknown route returns a 404 document", async ({ request }) => {
  const response = await request.get("/this-page-does-not-exist");
  expect(response.status()).toBe(404);
  expect(await response.text()).toContain("This page got lost.");
});

test("public pages have distinct titles and descriptions", async ({ page }) => {
  const pages = [
    { path: "/", title: /Find Remote Work That Fits Your Skills/ },
    { path: "/privacy", title: /Privacy/ },
    { path: "/terms", title: /Terms/ },
  ];
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const item of pages) {
    await page.goto(item.path);
    await expect(page).toHaveTitle(item.title);
    const title = await page.title();
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description?.trim().length).toBeGreaterThan(20);
    titles.add(title);
    descriptions.add(description ?? "");
  }
  expect(titles.size).toBe(pages.length);
  expect(descriptions.size).toBe(pages.length);
});

test("unknown routes render the custom 404 page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "This page got lost." }),
  ).toBeVisible();
});

test("robots, sitemap, manifest, icon, and share image are served", async ({
  request,
}) => {
  for (const path of [
    "/robots.txt",
    "/sitemap.xml",
    "/manifest.webmanifest",
    "/favicon.ico",
    "/icon.png",
    "/apple-icon.png",
    "/icon-192.png",
    "/icon-512.png",
    "/opengraph-image",
  ]) {
    const response = await request.get(path);
    expect(response.status(), `${path} should be available`).toBe(200);
  }

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /api/");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/privacy");
  expect(sitemap).toContain("/terms");
  expect(sitemap).not.toContain("/api/");
});

test("home CTA fits the required mobile and desktop viewports", async ({
  page,
}) => {
  for (const viewport of [
    { width: 375, height: 667 },
    { width: 768, height: 900 },
    { width: 1024, height: 900 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const pageWidth = await page
      .locator("body")
      .evaluate((element) => element.scrollWidth);
    expect(
      pageWidth,
      `no horizontal overflow at ${viewport.width}px`,
    ).toBeLessThanOrEqual(viewport.width);

    if (viewport.width < 768) {
      const stickyCta = page.getByRole("link", { name: /upload resume/i });
      await expect(stickyCta).toBeVisible();
      const bounds = await stickyCta.boundingBox();
      expect(bounds).not.toBeNull();
      expect(
        (bounds?.y ?? Infinity) + (bounds?.height ?? 0),
      ).toBeLessThanOrEqual(viewport.height);
    } else if (viewport.width === 1440) {
      const uploadCta = page.getByRole("button", {
        name: /extract my skills/i,
      });
      await expect(uploadCta).toBeVisible();
      const bounds = await uploadCta.boundingBox();
      expect(bounds).not.toBeNull();
      expect(
        (bounds?.y ?? Infinity) + (bounds?.height ?? 0),
      ).toBeLessThanOrEqual(viewport.height);
    }
  }
});

test("sample resume review and matching work without external processing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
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
            evidence: "Project experience",
          })),
        },
      }),
    }),
  );
  await page.route("**/api/match", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        jobs: [
          {
            job: {
              id: "7fc08242-6344-4865-8135-8a6a38bf19a0",
              source: "remotive",
              title: "ML Engineer",
              company: "Sample Labs",
              location: "Remote",
              isRemote: true,
              workplaceType: "remote",
              salary: null,
              applyUrl: "https://jobs.example/apply",
              sourceUrl:
                "https://remotive.com/remote-jobs/sample-labs-ml-engineer",
              postedAt: "2026-12-18T00:00:00.000Z",
            },
            score: 100,
            matched: ["Python", "SQL", "PyTorch", "RAG"],
            missing: ["Pandas"],
          },
        ],
        total: 1,
        topMissingSkills: [{ name: "Pandas", count: 1 }],
        nextCursor: null,
      }),
    }),
  );

  await page.goto("/");
  await page.locator("#resume-file").setInputFiles({
    name: "mila-resume.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-sample"),
  });
  await page.getByRole("button", { name: /extract my skills/i }).click();
  await expect(page.getByRole("heading", { name: "Mila Novak" })).toBeVisible();
  await page.getByRole("button", { name: /find matching jobs/i }).click();
  await page.getByRole("button", { name: /search jobs/i }).click();
  await expect(
    page.getByRole("heading", { name: "ML Engineer" }),
  ).toBeVisible();
  await expect(page.getByText("Pandas").first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: /view skill gaps/i }),
  ).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  const pageWidth = await page
    .locator("body")
    .evaluate((element) => element.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(1440);
});
