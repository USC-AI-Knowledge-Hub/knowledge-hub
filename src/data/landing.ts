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

/** Icons for the field links ("AI meets your field"). */
export const FIELD_ICONS: Record<string, string> = {
  Education: "school",
  "Project management": "view_timeline",
  "Public sector": "account_balance",
  Finance: "payments",
  Healthcare: "cardiology",
  HR: "groups",
  Legal: "balance",
  Marketing: "campaign",
};

/** "Where would you like to start?": four ways in, each a tinted tile on the home page. */
export const START_PATHS: readonly { to: string; icon: string; tone: string; title: string; body: string; cta: string }[] = [
  {
    to: "/start",
    icon: "menu_book",
    tone: "sage",
    title: "I'm new to AI",
    body: "Five quick questions place you and suggest a free first course. No technical background needed.",
    cta: "Find your level",
  },
  {
    to: "/learn",
    icon: "workspace_premium",
    tone: "clay",
    title: "I want a credential",
    body: "Courses and certifications by level and field, from free certificates to the exams employers name.",
    cta: "Browse courses",
  },
  {
    to: "/learn/lessons",
    icon: "auto_awesome",
    tone: "lavender",
    title: "I want to use AI better",
    body: "Guided lessons on making AI a real assistant for your work, with a tutor beside you.",
    cta: "Start a lesson",
  },
  {
    to: "/watch?tab=trends",
    icon: "explore",
    tone: "sand",
    title: "What's next in AI?",
    body: "Launches, research and talks from the last three weeks, from official channels first.",
    cta: "See the trends",
  },
];

/** The four general assistants shown first in "The right tool for your next idea". */
export const STARTER_TOOLS: readonly { id: string; job: string }[] = [
  { id: "chatgpt", job: "Everyday exploration" },
  { id: "claude", job: "Writing and explanations" },
  { id: "perplexity", job: "Search and research" },
  { id: "gemini", job: "Ideas and multimodal tasks" },
];
