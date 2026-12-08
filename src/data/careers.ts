/** Stay relevant (src/pages/Careers.tsx): the habits that make AI a working assistant. Also read by seo.ts. */

/** Habits that make AI a working assistant rather than a novelty. Each pairs with a lesson or page that teaches it. */
export const HABITS: readonly { icon: string; title: string; body: string; to: string; link: string }[] = [
  {
    icon: "assignment",
    title: "Give it the job, not just a question",
    body: "Say who it's for, what good looks like, what to avoid and the format you need. A one-line question gets a generic answer; a brief gets work you can use.",
    to: "/learn/prompting",
    link: "Prompting that works",
  },
  {
    icon: "badge",
    title: "Keep a standing brief",
    body: "Put your role, your audience, your style and your usual sources in the assistant's custom instructions or a project, so every chat starts from what it already knows about your work.",
    to: "/learn/ai-assistant",
    link: "Make AI a real assistant",
  },
  {
    icon: "conveyor_belt",
    title: "Hand over whole steps you repeat",
    body: "First drafts, summaries of long readings, meeting notes, cleaning a spreadsheet, turning notes into slides. Keep the judgment, the decisions and the final word for yourself.",
    to: "/learn/automation",
    link: "Automating routine work",
  },
  {
    icon: "fact_check",
    title: "Check before you rely on it",
    body: "Open every source it cites, re-run the numbers, and ask it what it's unsure about. The habit of checking is what employers mean by using AI responsibly.",
    to: "/learn/research-verification",
    link: "Research and verification",
  },
  {
    icon: "timer",
    title: "Measure whether it helps",
    body: "For a week, note the time each AI task took and what you had to fix. Keep the uses that save time without new errors and drop the ones that don't. That's the difference between a tool and a gimmick.",
    to: "/learn/ai-assistant",
    link: "Make AI a real assistant",
  },
  {
    icon: "lock",
    title: "Keep private work private",
    body: "Use a personal account, and never paste confidential or sensitive USC data into an AI tool. For drafts you'd rather not send to anyone's servers, the private assistant runs on your own device.",
    to: "/offline/assistant",
    link: "Private assistant",
  },
];
