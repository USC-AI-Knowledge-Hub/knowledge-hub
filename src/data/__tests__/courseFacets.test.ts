import { describe, expect, it } from "vitest";
import { ROADMAP } from "../roadmap";
import { PRICES, TIME_BUCKETS, hoursOf, listParam, matches, timeBucket } from "../courseFacets";

describe("course time", () => {
  it("reads the hours a course states, ignoring an exam's length", () => {
    expect(hoursOf("~5–6 h")).toBe(6);
    expect(hoursOf("~80 min")).toBeCloseTo(1.33, 1);
    expect(hoursOf("< 2 h")).toBe(2);
    expect(hoursOf("90–100 h over 12 months")).toBe(100);
    expect(hoursOf("21-h course + 160-min exam (120 questions)")).toBe(21);
    expect(hoursOf("90-min exam, 65 questions")).toBeNull();
    expect(hoursOf("Exam + prep")).toBeNull();
  });

  it("puts every roadmap course in a time bucket, and only says Varies when the time isn't stated", () => {
    const by = (time: string) => timeBucket({ time });
    expect(by("~1 h")).toBe("quick");
    expect(by("~4 h")).toBe("quick");
    expect(by("Short course")).toBe("quick");
    expect(by("~7 h")).toBe("day");
    expect(by("5 courses, ~11–12 h each")).toBe("long");
    expect(by("5-day course incl. exam")).toBe("long");
    expect(by("180-min exam")).toBe("varies");
    expect(by("Self-paced")).toBe("varies");
    const counts = Object.fromEntries(TIME_BUCKETS.map((b) => [b.id, ROADMAP.filter((r) => timeBucket(r) === b.id).length]));
    for (const b of TIME_BUCKETS) expect(counts[b.id], b.id).toBeGreaterThan(0);
  });
});

describe("course filters", () => {
  const r = ROADMAP.find((x) => x.id === "aws-ai-practitioner")!;
  it("combines filters, and an empty filter keeps everything", () => {
    expect(ROADMAP.filter((x) => matches(x, {}))).toHaveLength(ROADMAP.length);
    expect(matches(r, { prices: ["paid"], type: "exam", level: 2, jobs: true })).toBe(true);
    expect(matches(r, { prices: ["free"] })).toBe(false);
    expect(matches(r, { times: ["varies"] })).toBe(true);
    expect(matches(r, { q: "aws" })).toBe(true);
    expect(matches(r, { q: "nursing" })).toBe(false);
    // Every price filter finds something.
    for (const p of PRICES) expect(ROADMAP.some((x) => matches(x, { prices: [p.id] })), p.id).toBe(true);
  });

  it("reads lists from the address, dropping unknown values", () => {
    expect(listParam("quick,nope,day,quick", TIME_BUCKETS)).toEqual(["quick", "day"]);
    expect(listParam(null, PRICES)).toEqual([]);
  });
});
