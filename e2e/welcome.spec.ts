import { expect, test } from "@playwright/test";

// The home page's "Pick up where you left off": only for returning visitors, from what this browser saved.
test.describe("welcome back", () => {
  test("is hidden on a first visit", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pick up where you left off" })).toHaveCount(0);
  });

  test("shows the plan, a started path and the latest chat, and each link goes back to it", async ({ page }) => {
    const now = Date.now();
    await page.addInitScript((now) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("kh-tutor-mock", "1");
      localStorage.setItem("kh-tutor-model", JSON.stringify({ status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" }));
      localStorage.setItem("kh-plan", JSON.stringify({ level: 1, field: null, saved: ["elements-of-ai", "google-ai-essentials"], done: ["elements-of-ai"] }));
      localStorage.setItem("kh-progress", JSON.stringify(["what-is-genai"]));
      localStorage.setItem(
        "kh-assistant-chats",
        JSON.stringify([
          { id: "older", title: "Older chat", created: now - 9e7, updated: now - 9e7, messages: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] },
          { id: "latest", title: "Cover letter help", created: now, updated: now, messages: [{ role: "user", content: "Help with a cover letter" }, { role: "assistant", content: "Sure." }] },
        ]),
      );
      localStorage.setItem("kh-assistant-current", "older");
    }, now);
    await page.goto("/");
    const strip = page.getByRole("region", { name: "Pick up where you left off" });
    await expect(strip.getByRole("link")).toHaveCount(3);
    await expect(strip).toContainText("Google AI Essentials");
    await expect(strip).toContainText("1 of 2 done");
    await expect(strip).toContainText("What AI gets wrong");
    await expect(strip).toContainText("Cover letter help");

    await strip.getByRole("link", { name: /Cover letter help/ }).click();
    await expect(page).toHaveURL(/\/offline\/assistant\/?\?chat=latest$/);
    await expect(page.getByText("Sure.")).toBeVisible({ timeout: 20_000 });

    await page.goto("/");
    await page.getByRole("region", { name: "Pick up where you left off" }).getByRole("link", { name: /Google AI Essentials/ }).click();
    await expect(page).toHaveURL(/\/learn\?level=all&field=any#course-google-ai-essentials$/);
  });
});
