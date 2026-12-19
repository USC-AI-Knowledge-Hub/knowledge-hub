import { HubLinks } from "../components/HubLinks";
import { HUB_PAGES } from "../data/mainHub";
import { Link } from "react-router";
import { Icon } from "../components/Icon";
import { RoadmapCard } from "../components/RoadmapCard";
import { HABITS } from "../data/careers";
import { ROADMAP, ROADMAP_CHECKED } from "../data/roadmap";
import { longDate } from "../lib/format";


/** What to show alongside a credential, so it reads as ability rather than attendance. */
const PROOF: readonly { title: string; body: string }[] = [
  { title: "A before-and-after workflow", body: "One task you do often, done the old way and with AI: the time each took, what the AI got wrong and how you caught it." },
  { title: "A small project", body: "An app, an analysis, a set of slides or an automation you built with AI, with a short note on your part and the AI's." },
  { title: "Your prompt kit", body: "The briefs and checks you actually use for one kind of work, written so a colleague could pick them up." },
  { title: "A story you can tell", body: "In an interview, walk through a real task: why you used AI, how you briefed it, what you checked, and what you'd do differently." },
];

/**
 * Stay relevant: what employers ask for now, from the roadmap's job-posting research, the habits that make AI a
 * working assistant, and how to show proof alongside a credential.
 */
export function Careers() {
  const named = ROADMAP.filter((r) => r.jobs);
  return (
    <>
      <header className="page-head">
        <h1 className="display-s">Stay relevant with AI</h1>
        <p className="body-l muted measure">
          AI skills now show up in ordinary job postings, from HR and finance to healthcare marketing, not only in tech roles. What sets people apart
          isn't knowing the latest tool: it's using AI as a dependable assistant, checking its work, and being able to show it.
        </p>
        <p>
          <Link to="/start" className="btn filled sm state">
            <Icon name="explore" size={18} />
            Find your level
          </Link>{" "}
          <Link to="/learn" className="btn tonal sm state">
            <Icon name="workspace_premium" size={18} />
            All courses and certifications
          </Link>
        </p>
        <HubLinks pages={[HUB_PAGES.futureOfWork, HUB_PAGES.trends]} />
      </header>

      <section className="section" aria-labelledby="named-h">
        <div className="section-head">
          <div>
            <h2 id="named-h" className="headline-m">
              Named in real job postings
            </h2>
            <p className="body-m muted measure">
              Credentials and skills that real postings list as required or preferred, with the employer. These are the strongest picks for a CV.
              Found by the program's roadmap research, last checked {longDate(ROADMAP_CHECKED)}.
            </p>
          </div>
        </div>
        <div className="rm-grid">
          {named.map((r) => (
            <RoadmapCard key={r.id} item={r} />
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="habits-h">
        <div className="section-head">
          <div>
            <h2 id="habits-h" className="headline-m">
              Make AI a real assistant, not a gimmick
            </h2>
            <p className="body-m muted measure">Six habits that turn an AI tool into dependable help with real work.</p>
          </div>
        </div>
        <ol className="cr-habits">
          {HABITS.map((h) => (
            <li key={h.title} className="cr-habit">
              <Icon name={h.icon} size={28} />
              <h3 className="title-m">{h.title}</h3>
              <p className="body-m muted">{h.body}</p>
              <Link to={h.to} className="btn text sm state">
                {h.link}
                <Icon name="arrow_forward" size={18} />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="proof-h">
        <div className="section-head">
          <div>
            <h2 id="proof-h" className="headline-m">
              Pair every credential with proof
            </h2>
            <p className="body-m muted measure">Employers weigh hands-on proof most. Bring one of these for each credential on your CV.</p>
          </div>
        </div>
        <div className="cr-proof">
          {PROOF.map((p) => (
            <div key={p.title} className="cr-proof-item">
              <h3 className="title-m">{p.title}</h3>
              <p className="body-m muted">{p.body}</p>
            </div>
          ))}
        </div>
        <p className="body-m" style={{ marginTop: 16 }}>
          <Link to="/learn/lessons">Practice in the AI at work lessons</Link>, and share what you build on the <Link to="/team">AI Team boards</Link>.
        </p>
      </section>
    </>
  );
}
