/**
 * Everyday work tasks for the private assistant (/offline/assistant). Each one is a short form whose answers become
 * a clear brief for the model, plus a task instruction added to its system prompt, so a small on-device model gets
 * the context a good assistant needs: who it's for, what good looks like, and the material to work from.
 *
 * The models have a 4,096-token window, so pasted material is capped (MATERIAL_MAX) and the built brief always fits
 * in one question (CHAT_LIMITS.question in prompt.ts).
 */

export const MATERIAL_MAX = 2400;
export const BRIEF_MAX = 500;

export interface TaskField {
  id: string;
  label: string;
  kind: "text" | "area" | "select";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface AssistantTask {
  id: string;
  label: string;
  icon: string;
  /** One line under the label. */
  blurb: string;
  fields: TaskField[];
  /** Added to the system prompt for the rest of the chat, so follow-ups ("make it shorter") stay on task. */
  system: string;
  /** The question sent to the model, from the form's values. */
  build: (v: Record<string, string>) => string;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);
const material = (label: string, text: string) => `${label}:\n"""\n${clip(text.trim(), MATERIAL_MAX)}\n"""`;
const line = (label: string, value: string | undefined) => (value?.trim() ? `${label}: ${value.trim()}\n` : "");

export const ASSISTANT_TASKS: readonly AssistantTask[] = [
  {
    id: "email",
    label: "Draft an email",
    icon: "mail",
    blurb: "A clear first draft you can edit and send.",
    fields: [
      { id: "about", label: "What it needs to say", kind: "area", placeholder: "Ask Professor Lee for a one-week extension on the lab report because…", required: true },
      { id: "to", label: "Who it's to", kind: "text", placeholder: "My professor" },
      { id: "tone", label: "Tone", kind: "select", options: ["Polite and professional", "Friendly", "Brief and direct", "Formal"] },
    ],
    system: "Task: draft emails. Write a subject line and a short email body. Use only the facts the user gives; put anything missing in [square brackets] for them to fill in. Don't invent names, dates or details.",
    build: (v) => `Draft an email.\n${line("To", v.to)}${line("Tone", v.tone)}${material("What it needs to say", v.about ?? "")}`,
  },
  {
    id: "summarize",
    label: "Summarize something",
    icon: "summarize",
    blurb: "The key points of a reading, notes or a long message.",
    fields: [
      { id: "text", label: "Paste the text", kind: "area", placeholder: "Paste the reading, notes or message here", required: true },
      { id: "length", label: "How long", kind: "select", options: ["5 bullet points", "One short paragraph", "3 bullet points"] },
      { id: "for", label: "What you need it for", kind: "text", placeholder: "Class discussion on Thursday" },
    ],
    system: "Task: summarize. Summarize only what the text says; don't add outside facts. Keep every number, date and name exactly as written. If something important is unclear in the text, say so.",
    build: (v) => `Summarize this as ${v.length || "5 bullet points"}.\n${line("I need it for", v.for)}${material("Text", v.text ?? "")}`,
  },
  {
    id: "explain",
    label: "Explain an idea",
    icon: "school",
    blurb: "A concept in plain words, at your level, with an example.",
    fields: [
      { id: "topic", label: "What to explain", kind: "text", placeholder: "Standard deviation", required: true },
      { id: "level", label: "What you already know", kind: "select", options: ["New to it", "Some background", "Know the basics, want depth"] },
      { id: "context", label: "Where you met it (optional)", kind: "text", placeholder: "Intro statistics, week 3" },
    ],
    system: "Task: explain concepts. Explain in plain words at the user's level, give one concrete example, then one quick question to check understanding. Say clearly if you're unsure about a detail.",
    build: (v) => `Explain "${(v.topic ?? "").trim()}".\n${line("What I already know", v.level)}${line("Context", v.context)}`,
  },
  {
    id: "rewrite",
    label: "Rewrite or proofread",
    icon: "edit_note",
    blurb: "Clearer, shorter or more formal, with the changes listed.",
    fields: [
      { id: "text", label: "Paste your writing", kind: "area", placeholder: "Paste a paragraph, cover letter or message", required: true },
      { id: "goal", label: "Make it", kind: "select", options: ["Clearer", "Shorter", "More formal", "Fix grammar and spelling only"] },
    ],
    system: "Task: improve the user's own writing. Keep their meaning and voice; don't add new claims. Return the revised text, then a short list of what you changed and why.",
    build: (v) => `Rewrite this to be ${(v.goal || "clearer").toLowerCase()}.\n${material("My writing", v.text ?? "")}`,
  },
  {
    id: "actions",
    label: "Turn notes into actions",
    icon: "checklist",
    blurb: "Meeting or class notes into a list of who does what, by when.",
    fields: [{ id: "notes", label: "Paste your notes", kind: "area", placeholder: "Rough notes from a meeting, call or group project", required: true }],
    system: "Task: extract action items. List each action with an owner and a due date only if the notes say so; otherwise write [owner?] or [date?]. Then list open questions. Don't invent actions.",
    build: (v) => `Turn these notes into a list of actions (owner, due date) and open questions.\n${material("Notes", v.notes ?? "")}`,
  },
  {
    id: "plan",
    label: "Plan my week",
    icon: "calendar_month",
    blurb: "A realistic plan from your deadlines and hours.",
    fields: [
      { id: "goals", label: "Deadlines and goals", kind: "area", placeholder: "Stats problem set due Wed, read ch. 4 for Thu seminar, 12 hours of work shifts…", required: true },
      { id: "hours", label: "Hours you have for study", kind: "text", placeholder: "About 15" },
    ],
    system: "Task: plan time. Make a realistic day-by-day plan with breaks, putting the earliest deadlines and hardest work first. Flag if the goals don't fit the hours available.",
    build: (v) => `Plan my week.\n${line("Hours available", v.hours)}${material("Deadlines and goals", v.goals ?? "")}`,
  },
  {
    id: "interview",
    label: "Practice an interview",
    icon: "record_voice_over",
    blurb: "One question at a time, with feedback on each answer.",
    fields: [
      { id: "role", label: "The role", kind: "text", placeholder: "Marketing intern at a healthcare company", required: true },
      { id: "focus", label: "Focus on", kind: "select", options: ["A mix of questions", "How I use AI at work", "Teamwork and problem solving", "Why this role"] },
    ],
    system: "Task: run a practice job interview. Ask one question at a time and wait for the answer. After each answer give one strength and one specific improvement, then ask the next question.",
    build: (v) => `Interview me for this role. Ask your first question.\n${line("Role", v.role)}${line("Focus on", v.focus)}`,
  },
  {
    id: "feedback",
    label: "Get feedback on a draft",
    icon: "rate_review",
    blurb: "Strengths and specific improvements, without rewriting it for you.",
    fields: [
      { id: "text", label: "Paste your draft", kind: "area", placeholder: "An essay paragraph, a project summary or a pitch", required: true },
      { id: "criteria", label: "What it's judged on (optional)", kind: "text", placeholder: "Clear thesis, evidence, concise" },
    ],
    system: "Task: give feedback, not a rewrite. List three strengths and three specific improvements, quoting the part of the draft each one refers to. Don't rewrite the whole draft.",
    build: (v) => `Give me feedback on this draft.\n${line("Judged on", v.criteria)}${material("Draft", v.text ?? "")}`,
  },
];

export const taskById = new Map(ASSISTANT_TASKS.map((t) => [t.id, t]));

/** Whether every required field has something in it. */
export const ready = (t: AssistantTask, v: Record<string, string>) => t.fields.every((f) => !f.required || (v[f.id] ?? "").trim() !== "");

/** The standing brief: a few lines about the user, added to every chat. Kept in this browser only. */
const BRIEF_KEY = "kh-assistant-brief";

export function loadBrief(): string {
  try {
    return (localStorage.getItem(BRIEF_KEY) ?? "").slice(0, BRIEF_MAX);
  } catch {
    return "";
  }
}

export function saveBrief(text: string) {
  try {
    const t = text.trim().slice(0, BRIEF_MAX);
    if (t) localStorage.setItem(BRIEF_KEY, t);
    else localStorage.removeItem(BRIEF_KEY);
  } catch {
    /* Private mode: the brief lasts for this visit only. */
  }
}
