import { Link } from "react-router";
import type { RoadmapItem } from "../data/roadmap";
import { fieldOf } from "../data/roadmap";
import type { Difficulty } from "../data/types";
import { usePlan } from "../lib/roadmapPlan";
import { Icon } from "./Icon";
import { Level } from "./Level";
import "../styles/roadmap.css";

export const LEVEL_DIFFICULTY: Record<RoadmapItem["level"], Difficulty> = { 1: "beginner", 2: "intermediate", 3: "advanced" };

export const SIGNAL_LABEL: Record<RoadmapItem["signal"], string> = { exam: "Proctored exam", certificate: "Certificate" };
export const PRICE_LABEL: Record<RoadmapItem["price"], string> = { free: "Free", "free-cert-paid": "Free to learn, paid certificate", paid: "Paid" };

/**
 * One course or certification: what you get, what it costs, why it's on the list, and whether real job postings
 * name it. Save it to your plan, tick it off when you finish, or discuss it on its AI Team board.
 */
export function RoadmapCard({ item, headingLevel = 3 }: { item: RoadmapItem; headingLevel?: 2 | 3 | 4 }) {
  const { isSaved, isDone, toggleSaved, toggleDone } = usePlan();
  const saved = isSaved(item.id);
  const done = isDone(item.id);
  const H = `h${headingLevel}` as "h3";
  const field = fieldOf(item.topic);
  return (
    <article className={`rm-card card outlined${done ? " is-done" : ""}`} data-signal={item.signal} id={`course-${item.id}`}>
      <div className="rm-card-top">
        <Level level={LEVEL_DIFFICULTY[item.level]} />
        <span className={`rm-signal ${item.signal}`}>
          <Icon name={item.signal === "exam" ? "verified" : "workspace_premium"} size={16} />
          {SIGNAL_LABEL[item.signal]}
        </span>
        <span className={`rm-price ${item.price}`}>{PRICE_LABEL[item.price]}</span>
      </div>
      <div>
        <span className="label-l muted">{field ?? item.topic}</span>
        <H className="title-l rm-title">{item.title}</H>
        <p className="body-s muted">
          {item.provider} · {item.time}
        </p>
      </div>
      {item.jobs && (
        <p className="rm-jobs body-s">
          <Icon name="work" size={18} />
          <span>
            <strong>Named in job postings.</strong> {item.jobs}
          </span>
        </p>
      )}
      <p className="body-m">{item.why}</p>
      <dl className="rm-facts body-s">
        <div>
          <dt>Cost</dt>
          <dd>{item.cost}</dd>
        </div>
        <div>
          <dt>You get</dt>
          <dd>{item.credential}</dd>
        </div>
        <div>
          <dt>For</dt>
          <dd>{item.industry === "All" ? "Any field" : item.industry}</dd>
        </div>
      </dl>
      <div className="rm-actions">
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn tonal sm state">
          Go to course
          <Icon name="open_in_new" size={16} />
          <span className="visually-hidden">(opens {item.provider}'s site)</span>
        </a>
        <button type="button" className="btn outlined sm state" aria-pressed={saved} onClick={() => toggleSaved(item.id)}>
          <Icon name={saved ? "bookmark_added" : "bookmark_add"} size={18} filled={saved} />
          {saved ? "In my plan" : "Add to my plan"}
          <span className="visually-hidden">: {item.title}</span>
        </button>
        {saved && (
          <label className="rm-done">
            <input type="checkbox" checked={done} onChange={() => toggleDone(item.id)} />
            Finished<span className="visually-hidden"> {item.title}</span>
          </label>
        )}
        <Link to={`/team?board=${item.id}`} className="btn text sm state rm-discuss">
          <Icon name="forum" size={18} />
          Discuss
          <span className="visually-hidden"> {item.title}</span>
        </Link>
      </div>
    </article>
  );
}
