/**
 * The home page's case for AI courses and credentials: why they matter now, whatever your field, and where to
 * start. Every claim comes from the course and certification roadmap (roadmap.ts), so it stays true when the
 * roadmap is updated: the employers and credentials are read from its job-posting evidence.
 */
import { FIELDS, ROADMAP, fieldOf, roadmapById, type RoadmapItem } from "./roadmap";

const named = ROADMAP.filter((r) => r.jobs);
const free = ROADMAP.filter((r) => r.price !== "paid");
const exams = ROADMAP.filter((r) => r.signal === "exam");

export const ROADMAP_STATS = { total: ROADMAP.length, free: free.length, exams: exams.length, named: named.length } as const;

/** Why an AI credential belongs on a resume now. */
export const WHY: readonly { icon: string; title: string; body: string }[] = [
  {
    icon: "work",
    title: "Employers now ask for AI by name",
    body: "Real job postings name AI tools and credentials in roles far from tech: Microsoft 365 Copilot in wealth management and credit roles, GitHub Copilot and Claude Code at a healthcare marketing agency, and AI governance credentials in hospital compliance.",
  },
  {
    icon: "verified",
    title: "A credential shows you took it seriously",
    body: `Anyone can say they use ChatGPT. A course certificate shows you learned it properly, and a proctored exam, a supervised test like the ${exams.length} on our roadmap, carries the most weight with employers.`,
  },
  {
    icon: "diversity_3",
    title: "It matters whatever your major",
    body: `There are AI credentials for education, finance, healthcare, HR, law, marketing, project management and public service. A business, nursing or film student with one stands out from classmates who only list "familiar with AI".`,
  },
  {
    icon: "savings",
    title: "You can start free, this week",
    body: `${free.length} of the ${ROADMAP.length} courses on our roadmap are free to learn, and many take a few hours. Learn free first, then pay only for the one credential that fits the job you want.`,
  },
];

/** Fields with their own credentials, and how many roadmap items fit each (field-specific plus any-field ones). */
export const FIELD_TILES: readonly { field: string; own: number; total: number }[] = FIELDS.map((field) => ({
  field,
  own: ROADMAP.filter((r) => fieldOf(r.topic) === field).length,
  total: ROADMAP.filter((r) => fieldOf(r.topic) === field || r.industry.startsWith("All")).length,
}));

/** Six courses to start with: free first courses, the best-rated student course, and credentials employers name. */
const FEATURED_IDS = [
  "anthropic-ai-fluency-students",
  "elements-of-ai",
  "dlai-ai-prompting",
  "google-ai-essentials",
  "aws-ai-practitioner",
  "ms-ai-business-professional",
];
export const FEATURED: readonly RoadmapItem[] = FEATURED_IDS.map((id) => roadmapById.get(id)).filter((r): r is RoadmapItem => !!r);

/** An example "Licenses and certifications" section, built from real roadmap items, for the hero. */
export const EXAMPLE_RESUME: readonly RoadmapItem[] = ["aws-ai-practitioner", "anthropic-ai-fluency-students", "google-ai-essentials"]
  .map((id) => roadmapById.get(id))
  .filter((r): r is RoadmapItem => !!r);
