import { useCallback, useSyncExternalStore } from "react";
import { ROADMAP, type RoadmapLevel } from "../data/roadmap";

/**
 * A visitor's AI course plan, kept in this browser only: their level and field (from Find your level or the
 * filters), the courses they've saved to their plan, and the ones they've finished. Ids that are no longer on the
 * roadmap are ignored, so removing a course never breaks the page.
 *
 * The first time it's read it picks up progress from the older bucket list ("kh-buckets"): the same course keeps
 * the same id, so ticks carry over.
 */
const KEY = "kh-plan";
const OLD_KEY = "kh-buckets";
const listeners = new Set<() => void>();

export interface PlanState {
  level: RoadmapLevel | null;
  /** A field from the roadmap (e.g. "Finance"), or null for any field. */
  field: string | null;
  saved: string[];
  done: string[];
}

export const EMPTY_PLAN: PlanState = { level: null, field: null, saved: [], done: [] };

const valid = new Set(ROADMAP.map((r) => r.id));
const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === "string" && valid.has(id)))] : []);
const level = (v: unknown): RoadmapLevel | null => (v === 1 || v === 2 || v === 3 ? v : null);

/** A saved plan, cleaned up; anything it doesn't recognise is dropped. */
export function parse(raw: string | null): PlanState {
  try {
    const v = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const done = ids(v.done);
    return { level: level(v.level), field: typeof v.field === "string" && v.field ? v.field.slice(0, 60) : null, saved: [...new Set([...ids(v.saved), ...done])], done };
  } catch {
    return EMPTY_PLAN;
  }
}

/** The older bucket progress as a plan: the bucket becomes the level, and ticked courses on the roadmap stay ticked. */
export function fromBuckets(raw: string | null): PlanState {
  try {
    const v = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const done = ids(v.done);
    return { ...EMPTY_PLAN, level: level(v.bucket), saved: done, done };
  } catch {
    return EMPTY_PLAN;
  }
}

const read = (): PlanState => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parse(raw) : fromBuckets(localStorage.getItem(OLD_KEY));
  } catch {
    return EMPTY_PLAN;
  }
};

let snapshot: PlanState | null = null;
const current = () => (snapshot ??= read());

function write(next: PlanState) {
  snapshot = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* Private mode or blocked storage: it lasts for this visit only. */
  }
  listeners.forEach((l) => l());
}

export function usePlan() {
  const state = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    current,
    () => EMPTY_PLAN,
  );
  const setLevel = useCallback((l: RoadmapLevel | null) => write({ ...current(), level: l }), []);
  const setField = useCallback((f: string | null) => write({ ...current(), field: f }), []);
  /** Adds a course to the plan, or takes it off (and un-ticks it). */
  const toggleSaved = useCallback((id: string) => {
    const s = current();
    write(s.saved.includes(id) ? { ...s, saved: s.saved.filter((x) => x !== id), done: s.done.filter((x) => x !== id) } : { ...s, saved: [...s.saved, id] });
  }, []);
  /** Ticks a course off (saving it to the plan too), or un-ticks it. */
  const toggleDone = useCallback((id: string) => {
    const s = current();
    write(s.done.includes(id) ? { ...s, done: s.done.filter((x) => x !== id) } : { ...s, done: [...s.done, id], saved: s.saved.includes(id) ? s.saved : [...s.saved, id] });
  }, []);
  return { ...state, setLevel, setField, toggleSaved, toggleDone, isSaved: (id: string) => state.saved.includes(id), isDone: (id: string) => state.done.includes(id) };
}
