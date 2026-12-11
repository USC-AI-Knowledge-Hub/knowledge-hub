import { expect, test, type Page } from "@playwright/test";

/**
 * The offline assistant: a general-purpose chat on the on-device model. These use the mock model
 * (no download, canned replies); the real model is exercised by the @model tests in tutor.spec.ts.
 */

async function setup(page: Page, storage: Record<string, unknown> = {}) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(
    (entries) => {
      if (sessionStorage.getItem("kh-e2e-init")) return;
      sessionStorage.setItem("kh-e2e-init", "1");
      localStorage.setItem("kh-tutor-mock", "1");
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    },
    storage,
  );
}

const box = (page: Page) => page.getByRole("textbox", { name: "Message the assistant" });

async function ask(page: Page, text: string) {
  await box(page).fill(text);
  await box(page).press("Enter");
}

test.describe("offline assistant", () => {
  test("runs an everyday task from a short form, with the standing brief, and follows up on it", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });

    // Save a standing brief.
    await page.getByRole("button", { name: "Personalize" }).click();
    const dialog = page.getByRole("dialog", { name: "Make it yours" });
    await dialog.getByLabel("Your standing brief").fill("I'm a nursing student. Keep it short.");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();

    // Pick a task: the form waits for the required field.
    await page.getByRole("list", { name: "Everyday tasks" }).getByRole("button", { name: /Summarize something/ }).click();
    const form = page.getByRole("form", { name: "Summarize something" });
    await expect(form.getByRole("button", { name: "Start" })).toBeDisabled();
    await form.getByLabel("Paste the text").fill("The clinic moves to Building B on May 3. Bring your badge.");
    await form.getByRole("button", { name: "Start" }).click();
    await expect(page.getByText(/Mock reply to: Summarize this as 5 bullet points/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Context: standing brief, task")).toBeVisible();

    // A follow-up stays on the task, in the same chat.
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeVisible({ timeout: 15_000 });
    await ask(page, "Make it shorter");
    await expect(page.getByText("Remembered earlier questions: 1")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Context: standing brief, task")).toHaveCount(2);
  });

  test("suggests a model that fits the memory the device reports, and warns about one that doesn't", async ({ page }) => {
    await setup(page);
    await page.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", { value: 4, configurable: true }));
    await page.goto("/offline/assistant/");
    await expect(page.getByText("Best fit for this device")).toHaveCount(1);
    // The newer, bigger models are offered, and the 9B one is flagged as too big for a 4 GB device.
    const big = page.getByRole("radio", { name: /^Qwen3\.5 9B/ });
    await expect(big).toBeVisible();
    await big.check();
    await expect(page.locator("label", { has: big }).getByText("Probably too big for this device.")).toBeVisible();
    await expect(page.getByText(/probably won't load/)).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Gemma 4 E2B/ })).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Ministral 3 3B/ })).toBeVisible();
  });

  test("offers models from compact to large, downloads one, then chats and remembers", async ({ page }) => {
    await setup(page);
    await page.goto("/offline/assistant/");
    await expect(page.getByRole("heading", { level: 1, name: "Private assistant" })).toBeVisible();

    // All three sizes are offered, with the memory each needs.
    for (const tier of ["Compact", "Standard", "Large"]) await expect(page.getByRole("group", { name: tier })).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Qwen3 0\.6B/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /^Gemma 3 1B/ })).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Phi-4 mini/ })).toBeVisible();
    await page.getByRole("radio", { name: /^Llama 3\.2 3B/ }).check();
    await expect(page.getByRole("button", { name: /^Download 1\.8 GB/ })).toBeVisible();
    await expect(page.getByText(/Needs about 2\.3 GB of memory/)).toBeVisible();

    await page.getByRole("radio", { name: /^Qwen3 0\.6B/ }).check();
    await page.getByRole("button", { name: /^Download \d+ MB/ }).click();
    await expect(page.getByRole("progressbar", { name: "Download progress" })).toBeVisible();
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Qwen3 0.6B").first()).toBeVisible();
    // This page has its own message box, so the lesson tutor's button stays out of the way.
    await expect(page.getByRole("button", { name: /Ask the tutor/ })).toHaveCount(0);

    await ask(page, "What is photosynthesis?");
    await expect(page.getByText("Mock reply to: What is photosynthesis?")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Remembered earlier questions: 0")).toBeVisible();
    // While an answer is streaming the button says Stop; ask the next question once it's done.
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeVisible({ timeout: 15_000 });
    await ask(page, "And chlorophyll?");
    await expect(page.getByText("Remembered earlier questions: 1")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeVisible({ timeout: 15_000 });

    // The conversation and the model are still there on return.
    await page.reload();
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Mock reply to: What is photosynthesis?")).toBeVisible();
    await expect(page.getByText("Mock reply to: And chlorophyll?")).toBeVisible();

    await page.getByRole("button", { name: "New chat" }).click();
    await expect(page.getByText("Mock reply to: What is photosynthesis?")).toHaveCount(0);
    await expect(page.getByText("Pick a task, or ask anything below")).toBeVisible();
    await page.reload();
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Pick a task, or ask anything below")).toBeVisible();
    // The earlier chat waits in the list.
    await page.getByRole("navigation", { name: "Your chats" }).getByRole("button", { name: "What is photosynthesis?", exact: true }).click();
    await expect(page.getByText("Mock reply to: And chlorophyll?")).toBeVisible();
  });

  test("keeps several chats: switch, rename, search and delete them", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    const send = page.getByRole("button", { name: "Send", exact: true });
    const list = page.getByRole("navigation", { name: "Your chats" });

    await ask(page, "Plan my week");
    await expect(page.getByText("Mock reply to: Plan my week")).toBeVisible({ timeout: 15_000 });
    await expect(send).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "New chat" }).click();
    await ask(page, "Explain recursion");
    await expect(page.getByText("Mock reply to: Explain recursion")).toBeVisible({ timeout: 15_000 });
    await expect(send).toBeVisible({ timeout: 15_000 });

    // Both are listed under Today, newest first, and each opens its own conversation.
    await expect(list.getByRole("heading", { name: "Today" })).toBeVisible();
    await expect(list.getByRole("button", { name: /^(Plan my week|Explain recursion)$/ })).toHaveText(["Explain recursion", "Plan my week"]);
    await list.getByRole("button", { name: "Plan my week", exact: true }).click();
    await expect(page.getByText("Mock reply to: Plan my week")).toBeVisible();
    await expect(page.getByText("Mock reply to: Explain recursion")).toHaveCount(0);

    // Rename it; the new name sticks after a reload.
    await list.getByRole("button", { name: "Rename “Plan my week”" }).click();
    await list.getByLabel("Rename chat").fill("Week plan");
    await list.getByLabel("Rename chat").press("Enter");
    await expect(list.getByRole("button", { name: "Week plan", exact: true })).toBeVisible();
    await page.reload();
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 2, name: "Week plan" })).toBeVisible();

    // Search finds a chat by what was said in it.
    await page.getByLabel("Search your chats").fill("recursion");
    await expect(list.getByRole("button", { name: "Explain recursion", exact: true })).toBeVisible();
    await expect(list.getByRole("button", { name: "Week plan", exact: true })).toHaveCount(0);
    await page.getByLabel("Search your chats").fill("");

    // Delete asks first. A chat's tools show when you point at it.
    await list.getByRole("button", { name: "Explain recursion", exact: true }).hover();
    await list.getByRole("button", { name: "Delete “Explain recursion”" }).click();
    await list.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(list.getByRole("button", { name: "Explain recursion", exact: true })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("navigation", { name: "Your chats" }).getByRole("button", { name: "Explain recursion", exact: true })).toHaveCount(0);
  });

  test("personalizes the greeting, the theme and how answers appear", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Personalize" }).click();
    const dialog = page.getByRole("dialog", { name: "Make it yours" });
    await dialog.getByLabel(/What should it call you/).fill("Tommy");
    for (const name of ["Doheny", "Cardinal and gold", "Typewriter", "Leavey late night"]) await expect(dialog.getByRole("radio", { name: new RegExp(`^${name}`) })).toBeVisible();
    await dialog.getByRole("radio", { name: /^Typewriter/ }).check();
    await dialog.getByRole("radio", { name: /All at once/ }).check();
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(page.getByText(/, Tommy\.$/)).toBeVisible();
    await expect(page.locator(".as-app")).toHaveClass(/as-theme-typewriter/);
    await ask(page, "Hello there");
    await expect(page.getByText("Mock reply to: Hello there")).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".as-app")).toHaveClass(/as-theme-typewriter/);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kh-assistant-prefs") ?? "{}"))).toEqual({ theme: "typewriter", answers: "whole", name: "Tommy" });
  });

  test("pins a chat, downloads it, reads an attached file and starts a chat from the keyboard", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    const send = page.getByRole("button", { name: "Send", exact: true });
    const list = page.getByRole("navigation", { name: "Your chats" });

    // Attach a text file: its text joins the message, and the answer sees it.
    await page.locator('input[type="file"]').setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Lab report due Friday. Bring goggles.") });
    await expect(page.getByText("Added notes.txt to your message.")).toBeVisible();
    await expect(page.getByRole("list", { name: "Attached files" })).toContainText("notes.txt");
    await box(page).fill("Summarize this");
    await send.click();
    // The question shows the file by name; the model gets its text.
    await expect(page.locator(".as-msg.user .as-file")).toHaveText("descriptionnotes.txt");
    await expect(page.getByText(/Mock reply to: From the file notes\.txt/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("list", { name: "Attached files" })).toHaveCount(0);
    await expect(send).toBeVisible({ timeout: 15_000 });

    // Download it as Markdown.
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    expect(file.suggestedFilename()).toBe("summarize-this.md");
    const text = await (await file.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf8"));
    expect(text).toContain("**You:**");
    expect(text).toContain("Lab report due Friday.");

    // Ctrl+Shift+O starts a new chat; "/" jumps to the box.
    await page.locator("body").click();
    await page.keyboard.press("Control+Shift+O");
    await expect(page.getByText("Pick a task, or ask anything below")).toBeVisible();
    await page.keyboard.press("/");
    await expect(box(page)).toBeFocused();
    await ask(page, "Second chat");
    await expect(page.getByText("Mock reply to: Second chat")).toBeVisible({ timeout: 15_000 });
    await expect(send).toBeVisible({ timeout: 15_000 });

    // Pin the older chat: it moves to a Pinned group at the top, and stays pinned after a reload.
    await list.getByRole("button", { name: "Summarize this", exact: true }).hover();
    await list.getByRole("button", { name: "Pin “Summarize this”" }).click();
    await expect(list.getByRole("heading", { name: "Pinned" })).toBeVisible();
    await expect(list.locator(".as-group").first()).toContainText("Summarize this");
    await page.reload();
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("navigation", { name: "Your chats" }).getByRole("heading", { name: "Pinned" })).toBeVisible();
  });

  test("fits a phone, with the chat list in a drawer", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await expect(page.getByRole("button", { name: "New chat" })).not.toBeInViewport();
    await page.getByRole("button", { name: "Show your chats" }).click();
    await expect(page.getByRole("button", { name: "New chat" })).toBeInViewport();
  });

  test("a task starts from its form, and Shift+Enter writes a new line instead of sending", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await box(page).fill("line one");
    await box(page).press("Shift+Enter");
    await box(page).type("line two");
    await expect(box(page)).toHaveValue("line one\nline two");
    await expect(page.getByText(/Mock reply to:/)).toHaveCount(0);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText(/Mock reply to: line one/)).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "New chat" }).click();
    await page.getByRole("list", { name: "Everyday tasks" }).getByRole("button", { name: /Draft an email/ }).click();
    await page.getByLabel("What it needs to say").fill("Ask for a one-week extension");
    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByText(/Mock reply to: Draft an email\./)).toBeVisible({ timeout: 15_000 });
  });

  test("changing the model goes back to the list", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/assistant/");
    await expect(box(page)).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Change model" }).click();
    await expect(page.getByRole("heading", { name: "Choose a model" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("kh-tutor-model"))).toContain("unset");
  });

  test("without WebGPU, offers only the smallest model and asks first", async ({ page }) => {
    await setup(page, { "kh-tutor-device": "wasm" });
    await page.goto("/offline/assistant/");
    await expect(page.getByRole("radio")).toHaveCount(1);
    await expect(page.getByRole("radio", { name: /^SmolLM2 360M/ })).toBeChecked();
    const download = page.getByRole("button", { name: /^Download/ });
    await expect(download).toBeDisabled();
    await page.getByLabel("I understand it will be slow on this device.").check();
    await expect(download).toBeEnabled();
  });

  test("the lesson tutor offers its compact models only", async ({ page }) => {
    await setup(page);
    await page.goto("/");
    await page.getByRole("button", { name: /Ask the tutor/ }).click();
    const sheet = page.getByRole("dialog", { name: "AI tutor" });
    await sheet.getByRole("button", { name: "Choose a model" }).click();
    for (const name of [/^Qwen3 0\.6B/, /^Qwen3\.5 0\.8B/, /^Gemma 3 1B/, /^Qwen2\.5 0\.5B/, /^SmolLM2 360M/]) await expect(sheet.getByRole("radio", { name })).toBeVisible();
    await expect(sheet.getByRole("radio", { name: /^Llama 3\.2 3B/ })).toHaveCount(0);
    await expect(sheet.getByRole("radio")).toHaveCount(5);
  });

  test("the offline page links to the assistant once a model and the site are saved", async ({ page }) => {
    await setup(page, { "kh-tutor-model": { status: "downloaded", model: "qwen3-0.6b-mlc", device: "webgpu" } });
    await page.goto("/offline/");
    await page.getByRole("button", { name: "Save for offline use" }).click();
    await expect(page.getByText("Saved. It works offline.")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("link", { name: "Open the private assistant" }).click();
    await expect(page).toHaveURL(/\/offline\/assistant\/?$/);
    await expect(page.getByRole("heading", { level: 1, name: "Private assistant" })).toBeVisible();
  });
});
