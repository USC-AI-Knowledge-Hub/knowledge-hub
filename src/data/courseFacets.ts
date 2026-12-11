/**
 * Filters and badges for roadmap courses, shared by Courses and certifications (/learn) and the AI Team boards.
 * Time comes from each course's own "time" text, so a course whose time isn't stated in hours lands in "Varies"
 * rather than in a guess.
 */
import { fieldOf, type Price, type RoadmapItem } from "./roadmap";

export type TimeBucket = "quick" | "day" | "long" | "varies";

export const TIME_BUCKETS: readonly { id: TimeBucket; label: string; short: string }[] = [
  { id: "quick", label: "Up to 4 hours", short: "≤ 4 h" },
  { id: "day", label: "4 to 12 hours", short: "4–12 h" },
  { id: "long", label: "Longer programs", short: "12 h +" },
  { id: "varies", label: "Varies: exams and self-paced", short: "Varies" },
];

/** The most hours a course's time text states for the learning itself, or null when it doesn't say. */
export function hoursOf(time: string): number | null {
  const t = time.toLowerCase();
  let hours: number | null = null;
  // "~5–6 h", "21-h course", "< 2 h", "90–100 h": take the top of a range.
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?\s*-?\s*h\b/g)) hours = Math.max(hours ?? 0, Number(m[2] ?? m[1]));
  // "~80 min" counts; an exam's length ("90-min exam") is the test, not the learning, so it doesn't.
  if (hours === null) for (const m of t.matchAll(/(\d+)\s*-?\s*min\b(?!\s*exam)/g)) hours = Math.max(hours ?? 0, Number(m[1]) / 60);
  return hours;
}

export function timeBucket(r: Pick<RoadmapItem, "time">): TimeBucket {
  const t = r.time.toLowerCase();
  if (/\b\d+\s*courses\b|\b\d+-day\b|\bmonths?\b/.test(t)) return "long";
  if (/per part/.test(t)) return "varies";
  const h = hoursOf(t);
  if (h !== null) return h <= 4 ? "quick" : h <= 12 ? "day" : "long";
  return /\bshort\b/.test(t) ? "quick" : "varies";
}

export const PRICES: readonly { id: Price; label: string; short: string }[] = [
  { id: "free", label: "Free", short: "Free" },
  { id: "free-cert-paid", label: "Free to learn, paid certificate", short: "Free to learn" },
  { id: "paid", label: "Paid", short: "Paid" },
];
export const priceShort = (p: Price) => PRICES.find((x) => x.id === p)!.short;

export interface CourseFilter {
  q?: string;
  level?: 1 | 2 | 3 | null;
  prices?: readonly Price[];
  times?: readonly TimeBucket[];
  type?: "exam" | "certificate" | null;
  field?: string | null;
  jobs?: boolean;
}

/** Whether a course passes every filter that's set. Field keeps courses useful in any field, like the roadmap page. */
export function matches(r: RoadmapItem, f: CourseFilter): boolean {
  const q = f.q?.trim().toLowerCase();
  return (
    (!q || `${r.title} ${r.provider} ${r.topic}`.toLowerCase().includes(q)) &&
    (!f.level || r.level === f.level) &&
    (!f.prices?.length || f.prices.includes(r.price)) &&
    (!f.times?.length || f.times.includes(timeBucket(r))) &&
    (!f.type || r.signal === f.type) &&
    (!f.field || fieldOf(r.topic) === f.field || r.industry.startsWith("All")) &&
    (!f.jobs || !!r.jobs)
  );
}

/** Reads a comma-separated list from the address, keeping only known values. */
export function listParam<T extends string>(raw: string | null, known: readonly { id: T }[]): T[] {
  const ids = new Set(known.map((k) => k.id));
  return (raw ?? "")
    .split(",")
    .filter((x): x is T => ids.has(x as T))
    .filter((x, i, a) => a.indexOf(x) === i);
}
