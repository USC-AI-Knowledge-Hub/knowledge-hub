import type { GuidedLesson } from "../types";

export const stayRelevant: GuidedLesson = {
  module: "stay-relevant",
  objectives: [
    "Describe how AI skills now appear in ordinary job postings, not only in technical roles.",
    "Choose a credential that fits your field and pair it with proof of hands-on ability.",
    "Explain in an interview how you use AI on a real task, including how you check its work.",
  ],
  sections: [
    {
      heading: "AI skills are in ordinary job postings",
      body: "A few years ago, AI showed up mostly in postings for engineers and data scientists. Now it appears across ordinary roles. In the job postings collected for the Hub's course roadmap, employers named:\n\n- **Microsoft 365 Copilot** proficiency in business roles at a wealth management firm and a credit bureau\n- **GitHub Copilot and Claude Code** as skills at a healthcare marketing agency\n- the **AWS Certified AI Practitioner** as required at hire for a government services contractor\n- the **AIGP governance credential** as required or preferred for AI risk and compliance roles at a hospital\n\nThe pattern matters more than any single tool. Employers increasingly expect people to use the AI built into the software they already work in, and to do it responsibly. Tools will change; the habit of picking one up quickly and using it well is what lasts.",
      ask: "Why would a non-technical job ask for an AI tool like Copilot?",
    },
    {
      heading: "Skills that outlast any tool",
      body: "Specific products come and go, so it helps to separate the durable skills from the tool of the month. Across courses and postings, the same abilities keep coming back:\n\n- **Delegating well:** knowing which tasks to hand to AI and which to keep.\n- **Briefing clearly:** giving context, standards and format so the first answer is close.\n- **Checking:** verifying facts, numbers and sources before anything is used or shared.\n- **Protecting data:** keeping confidential and personal information out of tools that shouldn't have it.\n- **Explaining your process:** being able to say what the AI did and what you did.\n\nThese transfer from ChatGPT to Copilot to whatever arrives next year. A course on one tool is useful, but practice these five and you'll pick up the next tool in an afternoon.",
      ask: "If tools keep changing, which AI skills are worth building now?",
    },
    {
      heading: "Credentials: what they signal",
      body: "Not all certificates carry the same weight. Two kinds appear on the roadmap:\n\n- **Course certificates** show you completed a course, sometimes with graded work. Many are free, and they're a good way to learn and to show interest.\n- **Proctored exams** are supervised tests, such as the AWS AI Practitioner, Google Cloud Generative AI Leader or GitHub Copilot exams. They carry the most weight with employers because they're harder to pass without real knowledge.\n\nA sensible plan: take free courses first to learn, then add **one proctored exam** that matches your field or the jobs you want. Some field-specific credentials matter a lot in their own world, such as governance credentials in compliance, or specialist certificates in finance, HR and project management.\n\nCheck prices and requirements on the provider's page before paying, since they change often.",
      ask: "What's the difference between a course certificate and a proctored exam?",
    },
    {
      heading: "Proof beats paper",
      body: "A credential says you studied something. Proof shows you can do it, and employers weigh hands-on proof most. Pair every credential with something concrete:\n\n- **A before-and-after workflow:** one task you do often, done the old way and with AI, with the time each took and the errors you caught.\n- **A small project:** an analysis, an app, a set of slides or an automation, with a note on your part and the AI's.\n- **A prompt kit:** the briefs and checks you actually use for one kind of work, written so a colleague could use them.\n\nKeep these short and honest. A one-page write-up of a real task with real numbers is more convincing than a long list of tools you've tried. If you kept a one-week AI log, you already have the raw material.",
      ask: "What kind of proof should I show alongside an AI certificate?",
    },
    {
      heading: "Talking about AI in an interview",
      body: "\"Do you use AI?\" is now a common interview question, and \"yes, all the time\" is a weak answer. A strong answer is a short story about one real task:\n\n1. **The task:** what you needed to do and why it mattered.\n2. **Why AI:** what made it a good task to hand over.\n3. **How you briefed it:** the context and standards you gave.\n4. **How you checked:** what you verified, and one thing it got wrong.\n5. **The result:** time saved, quality, and what you'd do differently.\n\nThis shows the things employers worry about: judgment, honesty about mistakes, and care with data. Prepare two such stories, one from study and one from work or a project, and you'll stand out from candidates who only list tools.",
      ask: "How should I answer if an interviewer asks how I use AI?",
    },
  ],
  example: {
    title: "From course to job application",
    body: "**Who:** a business student aiming for operations roles.\n\n**Plan:** two free courses to learn (AI Fluency for Students, then Applied AI Foundations), then the Microsoft AI Business Professional exam, because the postings they want name Microsoft 365 Copilot.\n\n**Proof:** a one-page write-up of a real task from their campus job: turning a messy inventory spreadsheet into a weekly summary with Copilot in Excel. Before: about 90 minutes a week. After: about 25, including checking. One error caught: a merged cell made it double-count a category.\n\n**Interview story:** they walked through that task in two minutes, including the double-count and how they now check totals against the source. The interviewer asked follow-up questions about the check, not the tool.",
  },
  deliverable: "A one-page plan: your field, two free courses, one credential that fits it, one piece of proof you'll build, and a two-minute interview story about a real AI task.",
  questions: [
    {
      id: "postings",
      prompt: "According to the job postings the Hub collected, where do AI skills now appear?",
      options: ["Only in software engineering postings", "Across ordinary roles, such as business, marketing and compliance", "Only in postings at AI companies", "Nowhere yet; employers don't ask for them"],
      answer: 1,
      explain: "Postings named tools like Microsoft 365 Copilot in business roles and governance credentials in hospital compliance roles.",
    },
    {
      id: "copilot-why",
      prompt: "Why might a business role ask for Microsoft 365 Copilot skills?",
      options: [
        "Because Copilot replaces the need to know Excel",
        "Because employers expect people to use the AI built into the software they already work in",
        "Because Copilot is only for programmers",
        "Because it's required by law",
      ],
      answer: 1,
      explain: "AI is increasingly built into everyday tools, and employers want people who can use it well there.",
    },
    {
      id: "durable",
      prompt: "Which of these is a durable AI skill rather than a tool-specific one?",
      options: ["Knowing every menu in one app", "Checking facts, numbers and sources before using AI output", "Memorizing one model's version number", "Using the newest tool first"],
      answer: 1,
      explain: "Checking transfers to any tool, and it's what employers mean by responsible use.",
    },
    {
      id: "proctored",
      prompt: "Why do proctored exams usually carry more weight with employers than course certificates?",
      options: ["They're always free", "They're supervised tests that are harder to pass without real knowledge", "They never expire", "They're only available to employees"],
      answer: 1,
      explain: "Supervision makes the result a stronger signal of what you know.",
    },
    {
      id: "plan",
      prompt: "What plan does the roadmap suggest?",
      options: [
        "Collect as many certificates as possible",
        "Take free courses to learn, then add one proctored exam that fits your field, plus proof",
        "Skip courses and go straight to the most expensive exam",
        "Only take courses from one company",
      ],
      answer: 1,
      explain: "Learn free first, add one credential that matters for your field, and back it with something you can show.",
    },
    {
      id: "check-price",
      prompt: "Before paying for an AI certification exam, you should…",
      options: ["Assume the price on any list is current", "Check the price and requirements on the provider's own page", "Pay immediately before it sells out", "Ask an AI chatbot for the price"],
      answer: 1,
      explain: "Prices, exam codes and offers change often, so the provider's page is the source to trust.",
    },
    {
      id: "proof",
      prompt: "Which is the strongest proof to pair with a credential?",
      options: [
        "A long list of AI tools you've tried",
        "A one-page write-up of a real task, with the time saved and an error you caught",
        "A screenshot of your certificate",
        "A statement that you use AI daily",
      ],
      answer: 1,
      explain: "A concrete task with real numbers and an honest error shows ability, not just attendance.",
    },
    {
      id: "interview-weak",
      prompt: "In an interview you're asked, \"Do you use AI?\" Which answer is weakest?",
      options: [
        "A two-minute story about one real task and how you checked the result",
        "\"Yes, all the time, for everything.\"",
        "An example of where AI got something wrong and how you caught it",
        "A description of how you keep confidential data out of AI tools",
      ],
      answer: 1,
      explain: "It shows no judgment, no checking and no specific example.",
    },
    {
      id: "interview-parts",
      prompt: "Which belongs in a strong interview story about using AI?",
      options: ["The model's exact version number", "How you checked its work and one thing it got wrong", "How many prompts you wrote", "Which tool is the most popular"],
      answer: 1,
      explain: "Employers want to hear about judgment and honesty about mistakes.",
    },
    {
      id: "data",
      prompt: "Why do employers care about how you handle data with AI tools?",
      options: [
        "They don't; data handling is IT's job",
        "Confidential or personal information in the wrong tool can cause real harm and legal problems",
        "Because AI tools can't read data",
        "Because data makes answers slower",
      ],
      answer: 1,
      explain: "Careless use can expose confidential or personal information, so careful handling is part of using AI well.",
    },
    {
      id: "field",
      prompt: "You're aiming for compliance and risk roles. Which kind of credential does the roadmap suggest employers in that field name most?",
      options: ["A vibe coding course", "An AI governance credential such as AIGP", "A music generation course", "No credential at all"],
      answer: 1,
      explain: "AIGP was listed as required or preferred in hospital and bank AI governance postings.",
    },
    {
      id: "change",
      prompt: "The tools you trained on are replaced by new ones next year. What still counts?",
      options: ["Nothing; you'll need to start over", "The habits of delegating, briefing, checking and protecting data", "Only the certificates themselves", "The number of hours you spent"],
      answer: 1,
      explain: "Those habits transfer to any new tool, which is why they're the core of staying relevant.",
    },
  ],
  reflect: "Which job or field are you aiming for, and what one piece of proof could you build this month that would show you use AI well in it?",
  sources: [
    {
      title: "AI Certification & Course Roadmap (USC AI Knowledge Hub)",
      url: "https://sites.usc.edu/ai-knowledge-hub/",
      license: "Original",
      note: "The job-posting evidence, the credential types and the learn-then-prove plan come from the program's roadmap research.",
    },
  ],
};
