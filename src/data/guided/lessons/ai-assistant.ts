import type { GuidedLesson } from "../types";

export const aiAssistant: GuidedLesson = {
  module: "ai-assistant",
  objectives: [
    "Tell the difference between using AI as a gimmick and using it as a dependable assistant.",
    "Set up a standing brief and hand an assistant whole, well-defined steps of real work.",
    "Measure for one week whether each AI use actually saves time without adding errors.",
  ],
  sections: [
    {
      heading: "Gimmick or assistant?",
      body: "Most people's first weeks with AI look the same: a funny poem, a question it gets half right, a summary nobody checks. That's AI as a gimmick. It's impressive for a moment and changes nothing about how the work gets done.\n\nAn assistant is different. You'd describe a good human assistant by what they reliably take off your plate: they draft the routine email, pull together the notes, prepare the first version of the slides, and flag what they weren't sure about. You still decide what matters and you sign off on the result.\n\nThe same test works for AI. Ask of any use:\n\n- **Is it a real task** I'd otherwise do myself, this week?\n- **Can I judge the result** quickly and confidently?\n- **Does it save time after checking**, not just before?\n\nIf all three are yes, it's an assistant. If not, it's a toy, which is fine for play but not a work habit.",
      ask: "What's a quick way to tell whether an AI use is actually helping me?",
    },
    {
      heading: "Write a standing brief",
      body: "A new human assistant gets an orientation: who you are, who you work with, how you like things done. An AI assistant needs the same, and most tools let you save it so you don't retype it every time.\n\nPut these in custom instructions, or in a project for one course or job:\n\n- **Your role and situation:** \"I'm a second-year public health student working part time in a clinic's front office.\"\n- **Your audiences:** professors, a manager, patients, classmates.\n- **Your standards:** plain language, no invented facts, say when you're unsure, ask before assuming.\n- **Your formats:** emails under 150 words, notes as bullet points, citations in APA.\n- **Your sources:** the syllabus, the style guide, the policy document, uploaded once.\n\nKeep it short and specific, and edit it whenever an answer misses. A good standing brief is the single biggest step from generic answers to useful ones.",
      ask: "What should I put in custom instructions so every chat starts off useful?",
    },
    {
      heading: "Hand over whole steps",
      body: "Asking an assistant one-off questions uses a fraction of what it can do. The bigger gains come from handing over a whole step of work you repeat, with a clear brief and a clear finish line.\n\nGood steps to hand over share three traits: they're routine, they produce something you can check, and the stakes of a first draft are low. For example:\n\n- turning rough meeting notes into actions with owners and dates\n- drafting a reply to a common kind of email\n- summarizing a long reading into the five points you need for class\n- cleaning and describing a spreadsheet before you analyze it\n- building the outline and first draft of a slide deck from your notes\n\nKeep the parts that are the point of the work: the decisions, the argument, the judgment calls, and anything your instructor or employer expects to be yours. Delegation is a choice you make on purpose, not a default.",
      ask: "How do I choose which parts of my work to hand to an AI assistant?",
    },
    {
      heading: "Check, then trust a little more",
      body: "An assistant earns trust through a track record, and so does AI. The checking habit is what turns a risky tool into a dependable one.\n\nMatch the check to the task:\n\n- **Facts and figures:** confirm against the source, and open every link or citation it gives.\n- **Calculations and data:** re-run a sample by hand or ask it to show its working, then spot-check.\n- **Writing:** read it aloud for tone, and make sure nothing was added that you didn't say.\n- **Summaries:** compare against the original for anything missing or overstated.\n\nAsk the assistant to help you check: \"List what you're least sure about in this answer\" or \"Which claims here need a source?\" As you learn where a tool is reliable for a kind of task, you can check those parts lightly and save your attention for the parts where it slips.",
      ask: "How much should I check AI output once I've used it for a while?",
    },
    {
      heading: "Measure it for a week",
      body: "The honest way to know whether AI helps you is to measure it, briefly. For one week, keep a simple log of each AI task:\n\n- what the task was\n- how long it took with AI, including checking and fixing\n- roughly how long it would have taken without\n- what you had to correct\n\nAt the end of the week, sort the tasks into three groups. **Keep** the ones that saved real time with few corrections. **Fix** the ones that could work with a better brief or a different tool. **Drop** the ones where checking took as long as doing it yourself.\n\nThis log is also useful later. It's exactly the kind of evidence employers want when they ask how you use AI: a concrete task, the time saved, and the errors you caught.",
      ask: "Why bother logging my AI tasks for a week?",
    },
  ],
  example: {
    title: "One week, one log",
    body: "**Who:** a student who works 15 hours a week as an office assistant for a campus department.\n\n**Standing brief:** role, the department's tone (\"warm, brief, no jargon\"), the three kinds of email they answer most, and the office's event calendar uploaded as a file.\n\n**What they handed over:** first drafts of routine replies, turning the weekly meeting notes into an action list, and summarizing a 40-page policy update.\n\n**The log after a week:** replies went from about 10 minutes to 4, including checking; one draft invented a room number, caught on review. Meeting actions went from 20 minutes to 6 with no errors. The policy summary missed a deadline change in an appendix, so checking took nearly as long as reading it.\n\n**Decision:** keep the replies and the meeting notes, and drop policy summaries for now, or ask for a summary that quotes each date it mentions.",
  },
  deliverable: "A short standing brief for one course or job, plus a one-week log of AI tasks sorted into keep, fix and drop.",
  questions: [
    {
      id: "gimmick-test",
      prompt: "Which use is most clearly an assistant rather than a gimmick?",
      options: [
        "Asking it to write a poem about your cat",
        "Having it draft your weekly status email, which you check and send",
        "Asking it who will win the next election",
        "Generating ten logos for fun",
      ],
      answer: 1,
      explain: "It's a real task you'd otherwise do, the result is easy to judge, and it saves time even after checking.",
    },
    {
      id: "three-questions",
      prompt: "The lesson's three-question test asks whether a use is a real task, whether you can judge the result, and…",
      options: ["whether the tool is the newest model", "whether it saves time after checking", "whether the answer is long enough", "whether a classmate uses it too"],
      answer: 1,
      explain: "Time saved only counts once checking and fixing are included.",
    },
    {
      id: "brief-what",
      prompt: "What belongs in a standing brief (custom instructions or a project)?",
      options: [
        "Your passwords, so it can log in for you",
        "Your role, audiences, standards, formats and key source documents",
        "Only the name of the tool you're using",
        "A request to always agree with you",
      ],
      answer: 1,
      explain: "These are what a new assistant would need to know to work the way you do.",
    },
    {
      id: "brief-edit",
      prompt: "An answer keeps coming back too formal for your audience. What's the best fix?",
      options: ["Switch tools every time", "Add the tone you want to your standing brief", "Accept it; AI can't change tone", "Write longer questions"],
      answer: 1,
      explain: "Edit the standing brief whenever an answer misses, so every future chat starts from the fix.",
    },
    {
      id: "good-handoff",
      prompt: "Which is the best step to hand to an AI assistant?",
      options: [
        "Deciding which job offer to accept",
        "Turning rough meeting notes into actions with owners and dates",
        "Writing the argument of an essay your instructor grades on your reasoning",
        "Choosing your thesis topic for you",
      ],
      answer: 1,
      explain: "It's routine, produces something checkable, and a first draft is low-stakes. The others are decisions or work that's meant to be yours.",
    },
    {
      id: "keep-yours",
      prompt: "Which part of the work should you usually keep for yourself?",
      options: ["Formatting the references", "The decisions and judgment calls", "A first draft of a routine email", "Cleaning a messy spreadsheet"],
      answer: 1,
      explain: "Decisions, arguments and judgment are the point of the work, and they're what you're accountable for.",
    },
    {
      id: "check-data",
      prompt: "An assistant analyzed a spreadsheet and gave you totals. What's a sensible check?",
      options: [
        "None, computers don't make arithmetic mistakes",
        "Re-run a sample by hand or ask it to show its working, then spot-check",
        "Ask the same question again and accept the answer if it matches",
        "Check only whether the numbers look plausible",
      ],
      answer: 1,
      explain: "AI can misread columns or skip rows. A sample check or visible working catches most of these errors.",
    },
    {
      id: "check-help",
      prompt: "Which prompt helps you check an answer rather than just accept it?",
      options: ["\"Are you sure?\"", "\"List what you're least sure about in this answer and which claims need a source.\"", "\"Make it sound more confident.\"", "\"Shorten it.\""],
      answer: 1,
      explain: "Asking where it's least sure points your checking at the weakest parts.",
    },
    {
      id: "trust",
      prompt: "How should your checking change as you use a tool for a kind of task?",
      options: [
        "Stop checking after the first good answer",
        "Check lightly where it's proven reliable and closely where it has slipped before",
        "Check everything equally forever",
        "Only check when the answer looks wrong",
      ],
      answer: 1,
      explain: "Trust is earned by a track record for a specific kind of task, and attention goes where errors have happened.",
    },
    {
      id: "log-why",
      prompt: "Why keep a one-week log of AI tasks?",
      options: [
        "To prove you used AI the most",
        "To see which uses really save time after checking, and to have evidence for employers",
        "Because instructors require it",
        "To train the AI on your habits",
      ],
      answer: 1,
      explain: "The log separates real time savings from wishful thinking, and gives you concrete examples to talk about.",
    },
    {
      id: "drop",
      prompt: "Checking an AI summary of a policy took as long as reading the policy. What does the lesson suggest?",
      options: ["Keep doing it anyway", "Drop it, or change the brief so it quotes the details you need", "Use a longer summary", "Stop reading policies"],
      answer: 1,
      explain: "If checking costs as much as doing, it's not saving time. Drop it or change how you ask.",
    },
    {
      id: "privacy",
      prompt: "Your standing brief would be more useful with a list of clients' names and phone numbers. What should you do?",
      options: [
        "Add them; the AI needs real data",
        "Leave confidential or personal data out, and describe the situation in general terms instead",
        "Add them but delete the chat later",
        "Use a friend's account",
      ],
      answer: 1,
      explain: "Confidential and personal data doesn't belong in AI tools. A general description gives the assistant enough to work with.",
    },
  ],
  reflect: "Which task from your own week would make the best first hand-off to an AI assistant, and how would you know it had helped?",
  sources: [
    {
      title: "AI Fluency Framework (Rick Dakan and Joseph Feller)",
      url: "https://aifluencyframework.org/",
      license: "CC BY-NC-SA 4.0",
      note: "Built on the delegation and discernment competencies.",
    },
    {
      title: "USC AI Knowledge Hub",
      url: "https://sites.usc.edu/ai-knowledge-hub/",
      license: "Original",
      note: "The gimmick test, standing brief and one-week log are our own.",
    },
  ],
};
