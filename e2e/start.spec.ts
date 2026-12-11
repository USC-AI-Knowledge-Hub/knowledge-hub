import { expect, test, type Page } from "@playwright/test";

// Find your level (/start) and the course and certification roadmap (/learn) it places visitors on.
const ask = async (page: Page, q: RegExp, answer: string) => page.getByRole("radiogroup", { name: q }).getByRole("radio", { name: answer, exact: true }).click();

test.describe("find your level", () => {
  test("is reachable from the home page and the footer", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Find your level", exact: true }).first().click();
    await expect(page).toHaveURL(/\/start$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your AI level");
    await expect(page.getByRole("navigation", { name: "Learn pages" }).getByRole("link", { name: "Find your level" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Find your level" })).toBeVisible();
  });

  test("places a visitor on the roadmap with courses to start with, and opens their filtered list", async ({ page }) => {
    await page.goto("/start");
    await ask(page, /at least weekly/, "Yes");
    await ask(page, /context, examples/, "Yes");
    await ask(page, /check AI answers/, "Not sure");
    await ask(page, /multi-step work/, "Yes");
    await expect(page.getByText("Your starting point")).toHaveCount(0);
    await ask(page, /work experience/, "Yes");
    // Professional experience and careful prompting: Advanced.
    await expect(page.locator(".start-result h3")).toHaveText("Advanced");

    // Not sure counts as no: without careful prompting or checking, it's Intermediate.
    await ask(page, /context, examples/, "Not sure");
    await expect(page.locator(".start-result h3")).toHaveText("Intermediate");
    await page.getByLabel(/Your field/).selectOption("Finance");
    const first = page.locator(".start-first li");
    await expect(first).toHaveCount(3);
    await expect(first.last()).toContainText("Proctored exam");

    await page.getByRole("button", { name: "Show my courses" }).click();
    await expect(page).toHaveURL(/\/learn\?level=2&field=Finance$/);
    await expect(page.getByRole("heading", { level: 2, name: "Intermediate" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Beginner" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "AI Finance Professional (AIFP) Certification" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "AI in Healthcare Specialization" })).toHaveCount(0);

    // The level and field are remembered.
    await page.goto("/learn");
    await expect(page.getByRole("radio", { name: /Intermediate/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByLabel("Your field")).toHaveValue("Finance");
  });
});

test.describe("courses and certifications", () => {
  test("filters by proctored exams and job postings, and builds a plan that survives a reload", async ({ page }) => {
    await page.goto("/learn?level=all&field=any");
    await expect(page.getByText("43 of 43 courses and certifications")).toBeVisible();
    await page.getByRole("button", { name: "Named in job postings" }).click();
    await expect(page.locator(".rm-card")).toHaveCount(await page.locator(".rm-jobs").count());
    await expect(page.locator(".rm-card").first()).toContainText("Named in job postings");
    await page.getByRole("button", { name: "Show everything" }).first().click();

    const card = page.locator("#course-claude-101");
    await expect(card.getByRole("link", { name: /Go to course/ })).toHaveAttribute("href", "https://academy.claude.com/courses/claude-101");
    await card.getByRole("button", { name: /Add to my plan/ }).click();
    const plan = page.getByRole("region", { name: "My plan" });
    await expect(plan).toContainText("Claude 101");
    await expect(plan).toContainText("0 of 1 finished");
    await card.getByLabel(/Finished/).check();
    await expect(plan).toContainText("1 of 1 finished");
    await page.reload();
    await expect(page.getByRole("region", { name: "My plan" })).toContainText("1 of 1 finished");

    await card.getByRole("link", { name: /Discuss/ }).click();
    await expect(page).toHaveURL(/\/team\?board=claude-101$/);
  });

  test("filters by time and price, and reads the older free-to-learn link", async ({ page }) => {
    await page.goto("/learn?level=all&field=any");
    await page.getByLabel("Time").selectOption({ label: "Up to 4 hours" });
    await expect(page).toHaveURL(/time=quick/);
    await page.getByLabel("Price").selectOption({ label: "Free, certificate included" });
    const quickFree = await page.locator(".rm-card").count();
    expect(quickFree).toBeGreaterThan(3);
    expect(quickFree).toBeLessThan(43);
    await expect(page.getByText(`${quickFree} of 43 courses and certifications`)).toBeVisible();
    await page.getByLabel("Price").selectOption({ label: "Paid" });
    await expect(page.locator(".rm-card .rm-price.free")).toHaveCount(0);
    // A link from before the price filter still works.
    await page.goto("/learn?level=all&field=any&free=1");
    await expect(page.getByLabel("Price")).toHaveValue("learn");
    await expect(page.locator(".rm-card .rm-price.paid")).toHaveCount(0);
  });

  test("picks up progress from the older bucket list", async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem("kh-plan")) localStorage.setItem("kh-buckets", JSON.stringify({ bucket: 2, done: ["claude-101", "google-intro-genai"] }));
    });
    await page.goto("/learn");
    await expect(page.getByRole("region", { name: "My plan" })).toContainText("1 of 1 finished");
    await expect(page.getByRole("radio", { name: /Intermediate/ })).toHaveAttribute("aria-checked", "true");
  });

  test("Stay relevant shows the credentials job postings name", async ({ page }) => {
    await page.goto("/learn/careers");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stay relevant with AI");
    await expect(page.getByRole("heading", { name: /Artificial Intelligence Governance Professional/ })).toBeVisible();
    await expect(page.getByText(/Tampa General Hospital/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Make AI a real assistant, not a gimmick" })).toBeVisible();
  });

  test("the old full courses address leads to Watch", async ({ page }) => {
    await page.goto("/learn/courses");
    await expect(page).toHaveURL(/\/watch\/courses$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Full courses");
  });

  test("fits a phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const u of ["/start", "/learn", "/learn/careers", "/learn/lessons"]) {
      await page.goto(u);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), u).toBeLessThanOrEqual(0);
    }
  });
});
