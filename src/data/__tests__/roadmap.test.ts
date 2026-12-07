import { describe, expect, it } from "vitest";
import { FIELDS, LEVELS, ROADMAP, ROADMAP_CHECKED, TOPICS, fieldOf, itemsAt, roadmapById } from "../roadmap";
import { BUCKET_COURSES } from "../buckets";
import { fromBuckets, parse } from "../../lib/roadmapPlan";

describe("the course and certification roadmap", () => {
  it("has the spreadsheet's 43 items across three levels", () => {
    expect(ROADMAP).toHaveLength(43);
    expect(LEVELS.map((l) => itemsAt(l.id).length)).toEqual([8, 25, 10]);
    expect(ROADMAP_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("gives every item an id the board database accepts, a link over https and the fields the page shows", () => {
    expect(new Set(ROADMAP.map((r) => r.id)).size).toBe(ROADMAP.length);
    for (const r of ROADMAP) {
      expect(r.id).toMatch(/^[a-z0-9-]{1,40}$/);
      expect(r.url.startsWith("https://"), r.id).toBe(true);
      for (const k of ["title", "provider", "topic", "industry", "cost", "time", "credential", "why"] as const) expect(r[k], `${r.id} ${k}`).toBeTruthy();
    }
    expect(new Set(ROADMAP.map((r) => r.url)).size).toBe(ROADMAP.length);
  });

  it("keeps the older bucket ids for the same courses, so board posts and ticks carry over", () => {
    const same = BUCKET_COURSES.filter((c) => roadmapById.has(c.id));
    expect(same).toHaveLength(13);
    for (const c of same) expect(roadmapById.get(c.id)!.url).toBe(c.url);
  });

  it("marks the credentials real job postings name", () => {
    const named = ROADMAP.filter((r) => r.jobs);
    expect(named.length).toBeGreaterThanOrEqual(5);
    expect(roadmapById.get("iapp-aigp")?.jobs).toMatch(/Tampa General/);
  });

  it("reads fields from the industry topics", () => {
    expect(fieldOf("Industry: Finance")).toBe("Finance");
    expect(fieldOf("AI basics")).toBeNull();
    expect(FIELDS).toContain("Healthcare");
    expect(TOPICS).toContain("Prompting & daily work");
  });
});

describe("a visitor's plan", () => {
  it("drops what it doesn't recognise and keeps finished courses in the plan", () => {
    expect(parse(null)).toEqual({ level: null, field: null, saved: [], done: [] });
    expect(parse("not json")).toEqual({ level: null, field: null, saved: [], done: [] });
    expect(parse(JSON.stringify({ level: 2, field: "Finance", saved: ["claude-101", "nope"], done: ["iapp-aigp", 4] }))).toEqual({
      level: 2,
      field: "Finance",
      saved: ["claude-101", "iapp-aigp"],
      done: ["iapp-aigp"],
    });
    expect(parse(JSON.stringify({ level: 7 })).level).toBeNull();
  });

  it("picks up the older bucket progress", () => {
    const old = JSON.stringify({ bucket: 2, done: ["claude-101", "google-intro-genai", "dlai-ai-prompting"] });
    expect(fromBuckets(old)).toEqual({ level: 2, field: null, saved: ["claude-101", "dlai-ai-prompting"], done: ["claude-101", "dlai-ai-prompting"] });
    expect(fromBuckets(null).level).toBeNull();
  });
});
