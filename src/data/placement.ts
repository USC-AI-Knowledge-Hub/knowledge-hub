/**
 * Find your level: five yes / not sure / no questions that place a visitor on the course and certification
 * roadmap (roadmap.ts). Not sure counts as no, so a doubtful answer starts lower.
 */
import { ROADMAP, fieldOf, type RoadmapItem, type RoadmapLevel } from "./roadmap";

export const SELF_RATING = [
  { id: "weekly", question: "Do you use an AI tool like ChatGPT, Gemini or Claude at least weekly for school or work?", shows: "Regular use (Intermediate or higher)" },
  { id: "prompting", question: "When you prompt, do you give context, examples and a desired format, and then refine the answer?", shows: "Deliberate prompting" },
  { id: "critical", question: "Do you check AI answers for errors or made-up facts, and know when not to trust them?", shows: "Critical, responsible use" },
  { id: "advanced", question: "Have you used AI for multi-step work, such as research workflows, data analysis, custom assistants or automations?", shows: "Advanced use" },
  {
    id: "professional",
    question: "Do you have work experience in a field like software, data, cloud, security, compliance or project management, and want a specialist credential for it?",
    shows: "Ready for professional credentials (Advanced)",
  },
] as const;

export type RatingId = (typeof SELF_RATING)[number]["id"];
export type Answer = "yes" | "unsure" | "no";
export type Answers = Partial<Record<RatingId, Answer>>;

export interface Placement {
  level: RoadmapLevel;
  /** Why, in a sentence. */
  reason: string;
}

/** Where to start, or null until every question is answered. */
export function placeFor(a: Answers): Placement | null {
  if (SELF_RATING.some((q) => !a[q.id])) return null;
  const yes = (id: RatingId) => a[id] === "yes";
  if (!yes("weekly")) return { level: 1, reason: "You don't use an AI tool every week yet, so start with a free beginner course and make AI a weekly habit." };
  if (yes("professional") && (yes("prompting") || yes("critical")))
    return { level: 3, reason: "You use AI carefully and have the experience the professional credentials expect, so aim for one that fits your work." };
  if (yes("advanced") && (yes("prompting") || yes("critical")))
    return {
      level: 2,
      reason: "You already use AI for multi-step work, so take the agents and vibe coding courses at this level and add a proctored exam for your CV.",
    };
  return { level: 2, reason: "You use AI regularly, so the next step is using it systematically, with better prompts, workflows and judgment, and earning a credential." };
}

/**
 * Where to begin at a level: up to two free courses (useful in any field or in yours), then one credential that
 * carries weight (a proctored exam, preferring your field, then one named in job postings).
 */
export function firstSteps(level: RoadmapLevel, field: string | null): RoadmapItem[] {
  const here = ROADMAP.filter((r) => r.level === level);
  const fits = (r: RoadmapItem) => r.industry.startsWith("All") || (field !== null && fieldOf(r.topic) === field);
  const rank = (r: RoadmapItem) => (field && fieldOf(r.topic) === field ? 0 : 1) + (r.origin === "claude" ? 0 : 0.5);
  const free = here.filter((r) => r.price === "free" && fits(r)).sort((a, b) => rank(a) - rank(b)).slice(0, 2);
  const exams = here.filter((r) => r.signal === "exam" && !free.includes(r));
  const exam =
    exams.find((r) => field && fieldOf(r.topic) === field) ?? exams.find((r) => r.jobs && fits(r)) ?? exams.find(fits) ?? here.find((r) => !free.includes(r));
  return exam ? [...free, exam] : free;
}
