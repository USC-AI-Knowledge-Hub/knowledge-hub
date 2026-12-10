import { describe, expect, it } from "vitest";
import { allPaths } from "../../lib/seo";
import { MOVED, SECTIONS, sectionOf, tabsFor } from "../sections";

describe("site sections", () => {
  it("files every page under a section, so the rail can show where you are", () => {
    const lost = [...allPaths(), "/search", "/offline/assistant"].filter((p) => p !== "/search" && !sectionOf(p));
    expect(lost).toEqual([]);
  });

  it("links every section page to a real page", () => {
    const known = new Set(allPaths());
    for (const s of SECTIONS) for (const pg of s.pages) expect(known.has(pg.to), pg.to).toBe(true);
  });

  it("sends moved addresses to pages that exist", () => {
    for (const [from, to] of Object.entries(MOVED)) {
      expect(allPaths(), from).not.toContain(from);
      expect(allPaths(), to).toContain(to);
    }
  });

  it("lights the section a secondary page belongs to", () => {
    expect(sectionOf("/start")?.label).toBe("Learn");
    expect(sectionOf("/prompts/")?.label).toBe("Learn");
    expect(sectionOf("/tools/chatgpt")?.label).toBe("Tools");
    expect(sectionOf("/tools/compare/zapier-vs-n8n")?.label).toBe("Tools");
    expect(sectionOf("/offline/assistant")?.label).toBe("Offline AI");
    expect(sectionOf("/green")?.label).toBe("Offline AI");
    expect(sectionOf("/learn/path/student/llms")?.label).toBe("Learn");
    expect(sectionOf("/")?.label).toBe("Home");
  });

  it("shows tabs on a section's own pages only, with the most specific one current", () => {
    expect(tabsFor("/offline/assistant")?.current.label).toBe("Private assistant");
    expect(tabsFor("/tools/compare/zapier-vs-n8n")?.current.label).toBe("Compare tools");
    expect(tabsFor("/watch/courses/")?.current.label).toBe("Full courses");
    expect(tabsFor("/learn/careers")?.current.label).toBe("Stay relevant");
    expect(tabsFor("/learn")?.current.label).toBe("Courses and certifications");
    expect(tabsFor("/tools/chatgpt")).toBeUndefined(); // a tool's page has its own way back
    expect(tabsFor("/learn/llms")).toBeUndefined();
    expect(tabsFor("/")).toBeUndefined();
    expect(tabsFor("/watch")?.current.label).toBe("Lessons");
    expect(tabsFor("/watch", "?tab=talks")?.current.label).toBe("Talks and podcasts");
    expect(tabsFor("/watch", "?tab=nonsense")?.current.label).toBe("Lessons");
  });
});
