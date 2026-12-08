import { describe, expect, it } from "vitest";
import { ASSISTANT_TASKS, MATERIAL_MAX, ready, taskById } from "../assistantTasks";
import { CHAT_LIMITS, buildChatMessages } from "../tutor/prompt";

const fill = (n: number) => "x".repeat(n);

describe("the private assistant's everyday tasks", () => {
  it("has eight tasks with unique ids, each needing at least one field", () => {
    expect(ASSISTANT_TASKS).toHaveLength(8);
    expect(new Set(ASSISTANT_TASKS.map((t) => t.id)).size).toBe(8);
    for (const t of ASSISTANT_TASKS) {
      expect(t.fields.some((f) => f.required), t.id).toBe(true);
      expect(t.system, t.id).toMatch(/^Task: /);
      for (const f of t.fields) if (f.kind === "select") expect(f.options?.length, `${t.id} ${f.id}`).toBeGreaterThan(1);
    }
  });

  it("waits for the required fields before it can start", () => {
    const email = taskById.get("email")!;
    expect(ready(email, {})).toBe(false);
    expect(ready(email, { about: "   " })).toBe(false);
    expect(ready(email, { about: "Ask for an extension" })).toBe(true);
  });

  it("builds a brief that keeps the material and always fits in one question", () => {
    for (const t of ASSISTANT_TASKS) {
      const values = Object.fromEntries(t.fields.map((f) => [f.id, f.kind === "area" ? fill(MATERIAL_MAX + 500) : f.options?.[0] ?? "something"]));
      const q = t.build(values);
      expect(q.length, t.id).toBeLessThanOrEqual(CHAT_LIMITS.question);
    }
    const summary = taskById.get("summarize")!.build({ text: "The deadline moved to May 3.", length: "3 bullet points", for: "" });
    expect(summary).toContain('"""\nThe deadline moved to May 3.\n"""');
    expect(summary).toMatch(/^Summarize this as 3 bullet points\./);
    expect(summary).not.toContain("I need it for");
  });

  it("puts the standing brief and the task instruction in the system prompt", () => {
    const [system, user] = buildChatMessages([], "Hello", new Date("2026-12-01"), { brief: "I'm a nursing student.", task: "Task: summarize." });
    expect(system.content).toContain("About the user, in their own words: I'm a nursing student.");
    expect(system.content).toContain("Task: summarize.");
    expect(user.content).toBe("Hello");
    const [plain] = buildChatMessages([], "Hello", new Date("2026-12-01"));
    expect(plain.content).not.toContain("About the user");
  });
});
