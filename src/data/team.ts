/**
 * AI Team: the discussion boards. There is one board for each course and certification on the roadmap,
 * and one general board for AI tools. Posts live on the site's own database (supabase/schema.sql, set up
 * as described in supabase/README.md); until a database is connected the boards work on each visitor's own
 * device, so nothing is shared. A board's id is stored with every post, so don't change one once it's in use.
 */

export interface Topic {
  id: string;
  label: string;
  icon: string;
  /** What the box asks for when this topic is picked. */
  hint: string;
}

/** What students post about on a course's board. */
export const COURSE_TOPICS: readonly Topic[] = [
  { id: "questions", label: "Questions", icon: "help", hint: "What are you stuck on or unsure about?" },
  { id: "learned", label: "What I learned", icon: "lightbulb", hint: "A takeaway worth sharing" },
  { id: "resources", label: "Resources", icon: "bookmark", hint: "A link, video or article that helped" },
  { id: "tips", label: "Study tips", icon: "checklist", hint: "How you worked through it" },
];

/** What students post about on the tools board. */
export const TOOL_TOPICS: readonly Topic[] = [
  { id: "videos", label: "Videos", icon: "smart_display", hint: "A video that helped you learn" },
  { id: "articles", label: "Articles", icon: "article", hint: "A guide, post or paper worth reading" },
  { id: "new", label: "New tools and features", icon: "new_releases", hint: "Something new a tool can do" },
  { id: "prompts", label: "Prompts and tips", icon: "lightbulb", hint: "A prompt or habit that works" },
  { id: "help", label: "Questions", icon: "help", hint: "Ask what worked for others" },
];

export const topicById = new Map<string, Topic>([...COURSE_TOPICS, ...TOOL_TOPICS].map((t) => [t.id, t]));

import { BUCKET_COURSES } from "./buckets";
import { LEVELS, ROADMAP, type RoadmapLevel } from "./roadmap";

/** How the course boards are grouped on the AI Team page: by roadmap level, then the earlier courses. */
export interface BoardGroup {
  id: string;
  title: string;
  note: string;
}

export const BOARD_GROUPS: readonly BoardGroup[] = [
  ...LEVELS.map((l) => ({ id: `level-${l.id}`, title: l.name, note: l.who })),
  { id: "earlier", title: "Earlier program courses", note: "Courses from the program's first list that aren't on the roadmap. Their boards stay open" },
];

export interface BoardDef {
  id: string;
  kind: "tools" | "course";
  title: string;
  /** Who runs the course. */
  provider?: string;
  /** The course's roadmap level, if it's on the roadmap. */
  level?: RoadmapLevel;
  /** Which group of boards it's listed in (BOARD_GROUPS). */
  group?: string;
  /** The course's own page. Course pages can change, so students are told to check them. */
  url?: string;
  topics: readonly Topic[];
}

export const TOOLS_BOARD: BoardDef = { id: "tools", kind: "tools", title: "AI tools", topics: TOOL_TOPICS };

/**
 * One board per course or certification on the roadmap (roadmap.ts), plus the earlier bucket courses that aren't
 * on it, so their posts stay reachable. Board ids are the course ids, which the roadmap shares with the bucket list.
 */
export const COURSE_BOARDS: readonly BoardDef[] = [
  ...ROADMAP.map((r) => ({
    id: r.id,
    kind: "course" as const,
    title: r.title,
    provider: r.provider,
    level: r.level,
    group: `level-${r.level}`,
    url: r.url,
    topics: COURSE_TOPICS,
  })),
  ...BUCKET_COURSES.filter((c) => !ROADMAP.some((r) => r.id === c.id)).map((c) => ({
    id: c.id,
    kind: "course" as const,
    title: c.title,
    provider: c.provider,
    group: "earlier",
    url: c.url,
    topics: COURSE_TOPICS,
  })),
];

export const boardsIn = (group: string) => COURSE_BOARDS.filter((b) => b.group === group);

export const BOARDS: readonly BoardDef[] = [TOOLS_BOARD, ...COURSE_BOARDS];
export const boardById = new Map(BOARDS.map((b) => [b.id, b]));

/** A board from an address's `board` value, or null when it isn't one. */
export const boardFor = (id: string | null): BoardDef | null => (id ? (boardById.get(id) ?? null) : null);

/**
 * Where posts are shared, set when the site is built from repository variables. Firebase (FIREBASE_API_KEY and
 * FIREBASE_PROJECT_ID, see firebase/README.md) is used when it's set; the older Supabase database (BOARD_URL and
 * BOARD_ANON_KEY) otherwise. With neither, posts stay on each visitor's device.
 */
export const DATABASE = {
  url: (import.meta.env.VITE_BOARD_URL as string | undefined) ?? "",
  anonKey: (import.meta.env.VITE_BOARD_KEY as string | undefined) ?? "",
  firebase: {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined) ?? "",
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined) ?? "",
    /** For testing a build against the local emulators: "127.0.0.1:8080,http://127.0.0.1:9099". */
    emulators: (import.meta.env.VITE_FIREBASE_EMULATORS as string | undefined) ?? "",
  },
};
