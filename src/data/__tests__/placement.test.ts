import { describe, expect, it } from "vitest";
import { SELF_RATING, firstSteps, placeFor, type Answers } from "../placement";

const answers = (weekly: string, prompting: string, critical: string, advanced: string, professional = "no") =>
  ({ weekly, prompting, critical, advanced, professional }) as Answers;

describe("find your level", () => {
  it("waits until every question is answered", () => {
    expect(SELF_RATING).toHaveLength(5);
    expect(placeFor({})).toBeNull();
    expect(placeFor({ weekly: "yes", prompting: "yes", critical: "yes", advanced: "yes" })).toBeNull();
  });

  it("starts at Beginner without weekly use, whatever else is said", () => {
    expect(placeFor(answers("no", "yes", "yes", "yes", "yes"))?.level).toBe(1);
    expect(placeFor(answers("unsure", "yes", "yes", "yes", "yes"))?.level).toBe(1);
  });

  it("starts at Intermediate with weekly use, including advanced users without professional experience", () => {
    expect(placeFor(answers("yes", "no", "no", "no"))?.level).toBe(2);
    expect(placeFor(answers("yes", "yes", "yes", "yes"))?.level).toBe(2);
    expect(placeFor(answers("yes", "yes", "yes", "yes"))?.reason).toMatch(/agents and vibe coding/);
  });

  it("needs professional experience plus careful prompting or checking for Advanced", () => {
    expect(placeFor(answers("yes", "yes", "no", "no", "yes"))?.level).toBe(3);
    expect(placeFor(answers("yes", "no", "yes", "no", "yes"))?.level).toBe(3);
    expect(placeFor(answers("yes", "no", "no", "yes", "yes"))?.level).toBe(2);
    expect(placeFor(answers("yes", "unsure", "unsure", "yes", "yes"))?.level).toBe(2);
  });

  it("suggests free courses first, then a credential that carries weight, preferring your field", () => {
    const fin = firstSteps(2, "Finance");
    expect(fin).toHaveLength(3);
    expect(fin.slice(0, 2).every((r) => r.price === "free")).toBe(true);
    expect(fin[2].signal).toBe("exam");
    expect(fin[2].topic).toBe("Industry: Finance");
    const any = firstSteps(2, null);
    expect(any[2].signal).toBe("exam");
    expect(firstSteps(1, null).length).toBeGreaterThanOrEqual(2);
    expect(firstSteps(3, null).every((r) => r.level === 3)).toBe(true);
  });
});
