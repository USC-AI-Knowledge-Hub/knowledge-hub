import { paths } from "./learn";
import { tools } from "./tools";

/**
 * Questions on the home page. They are written the way people search for them, and the same
 * text goes into the page's structured data, so what search engines read matches what visitors see.
 */
export interface Faq {
  q: string;
  /** Plain text. */
  a: string;
  /** Where to go next. */
  link: { to: string; label: string };
}

const stepCount = (id: string) => {
  const p = paths.find((x) => x.id === id);
  return p ? p.steps.length : 0;
};

export const faqs: Faq[] = [
  {
    q: "Do I need an AI certification if I'm not studying tech?",
    a: `It helps whatever your field. Job postings now name AI tools and credentials in marketing, finance, HR, healthcare and compliance roles, not only in tech. A free course shows you learned AI properly; a proctored exam carries the most weight. Pair it with a real example of how you used AI, and you stand out from applicants who only write "familiar with AI".`,
    link: { to: "/learn", label: "See courses and certifications" },
  },
  {
    q: "How do I start learning to use AI?",
    a: `Find your level first: five questions place you on the course and certification roadmap, with free courses to start with. Then pick a learning path: AI as your assistant, Faculty path, Research path or Builder path. Each is a short sequence of guided lessons that starts with how AI works and ends with a small project you can use. If you only have half an hour, read “What generative AI actually is” first.`,
    link: { to: "/start", label: "Find your level" },
  },
  {
    q: "I'm a professor and new to AI. Where should I begin?",
    a: `Start with the Faculty path. Its ${stepCount("faculty")} lessons cover how the models work and where they go wrong, how to prompt well, teaching with AI, redesigning assessment, research workflows, and policy and academic integrity. None of it needs coding.`,
    link: { to: "/learn/path/faculty", label: "Open the Faculty path" },
  },
  {
    q: "How can students use AI for coursework without breaking the rules?",
    a: `The AI as your assistant path walks through using AI to understand, draft and check your work, with a lesson on integrity. Rules differ by course, so it teaches you to read your syllabus and use AI only in the ways your instructors allow.`,
    link: { to: "/learn/path/student", label: "Open AI as your assistant" },
  },
  {
    q: "Which AI tools should I use?",
    a: `The tools page reviews ${tools.length} AI tools the same way: what each is best at, where it fails, and what it means for your privacy and your coursework. Filter by the job you are trying to do, such as writing, research, studying or teaching.`,
    link: { to: "/tools", label: "Find the right tool" },
  },
  {
    q: "Is the AI tutor private?",
    a: `The tutor runs a small language model inside your browser, on your own device. After the one-time model download, nothing you type is sent to a server. A small model can be wrong, so the tutor shows the notes it used.`,
    link: { to: "/learn", label: "Try it from any lesson" },
  },
  {
    q: "How often is the video library updated?",
    a: `Every morning. An automated run searches YouTube for each tool, filters out hype and low-quality videos, and sorts what is left by tool and difficulty, so beginners and experienced users each find something to watch.`,
    link: { to: "/watch", label: "Browse the videos" },
  },
];
