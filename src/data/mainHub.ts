/**
 * The main USC AI Knowledge Hub site (sites.usc.edu/ai-knowledge-hub) and the Price School's page about it.
 * This site links to the matching section there from its own pages and from the footer, so visitors can move
 * between the two. Addresses come from the live site; check them when its menu changes.
 */
export const MAIN_HUB = "https://sites.usc.edu/ai-knowledge-hub/";

export interface HubPage {
  id: string;
  label: string;
  url: string;
  /** One line on what's there, for the links on this site's pages. */
  blurb: string;
}

export const HUB_PAGES = {
  home: { id: "home", label: "USC AI Knowledge Hub", url: MAIN_HUB, blurb: "The main Hub site: tools, skills, trends and the people behind them." },
  start: { id: "start", label: "Start here", url: `${MAIN_HUB}start-here/`, blurb: "Three learning buckets, by how much AI you've used." },
  courses: { id: "courses", label: "AI courses and certifications", url: `${MAIN_HUB}start-here/courses-certifications/`, blurb: "The Hub's catalog of courses, by level, topic, cost and proof." },
  tools: { id: "tools", label: "AI tools for USC students, compared", url: `${MAIN_HUB}ai-tools/`, blurb: "Ten tools side by side, with what USC provides." },
  toolsInAction: { id: "toolsInAction", label: "Hands-on with AI tools", url: `${MAIN_HUB}ai-tools-in-action/`, blurb: "Fellows try the tools on real tasks." },
  engineering: { id: "engineering", label: "AI for engineering students", url: `${MAIN_HUB}ai-for-your-field/engineering/`, blurb: "What AI means for engineering work and study." },
  education: { id: "education", label: "AI for education students", url: `${MAIN_HUB}ai-for-your-field/education/`, blurb: "What AI means for teaching and learning." },
  trends: { id: "trends", label: "AI trends", url: `${MAIN_HUB}whats-next/ai-trends/`, blurb: "AI news, sorted into higher education, policy and research." },
  realityCheck: { id: "realityCheck", label: "AI reality check", url: `${MAIN_HUB}whats-next/ai-reality-check/`, blurb: "Fellows ask several models the same question and record where they're wrong." },
  futureOfWork: { id: "futureOfWork", label: "AI and the future of work: reading list", url: `${MAIN_HUB}whats-next/ai-work-reading-list/`, blurb: "Readings and videos on how AI is changing jobs." },
  training: { id: "training", label: "AI training module", url: `${MAIN_HUB}ai-training-module/`, blurb: "The Hub's AI training module." },
  community: { id: "community", label: "Community", url: `${MAIN_HUB}community/`, blurb: "The students who write and test the Hub." },
  priceSchool: { id: "priceSchool", label: "AI Knowledge Hub at the Price School", url: "https://priceschool.usc.edu/ai-knowledge-hub/", blurb: "The USC Price School's page about the Hub." },
} satisfies Record<string, HubPage>;

/** The footer's column of links to the main site, in its own menu order. */
export const HUB_FOOTER: readonly HubPage[] = [
  HUB_PAGES.home,
  HUB_PAGES.start,
  HUB_PAGES.courses,
  HUB_PAGES.tools,
  HUB_PAGES.trends,
  HUB_PAGES.realityCheck,
  HUB_PAGES.training,
  HUB_PAGES.community,
  HUB_PAGES.priceSchool,
];
