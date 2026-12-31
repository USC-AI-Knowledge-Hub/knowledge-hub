import { HubLinks } from "../components/HubLinks";
import { HUB_PAGES } from "../data/mainHub";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Icon } from "../components/Icon";
import { Bars } from "../components/Level";
import { LEVEL_DIFFICULTY, SIGNAL_LABEL } from "../components/RoadmapCard";
import { Segmented } from "../components/Segmented";
import { SELF_RATING, firstSteps, placeFor, type Answer, type Answers } from "../data/placement";
import { FIELDS, levelById } from "../data/roadmap";
import { usePlan } from "../lib/roadmapPlan";
import "../styles/start.css";
import "../styles/roadmap.css";

const OPTIONS: { value: Answer; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "unsure", label: "Not sure" },
  { value: "no", label: "No" },
];

/**
 * Find your level: five questions and your field place you on the course and certification roadmap, with the
 * courses to begin with. Answers stay on the page; the level and field you choose are saved to your plan.
 */
export function Start() {
  const [answers, setAnswers] = useState<Answers>({});
  const plan = usePlan();
  const [field, setFieldDraft] = useState<string>(plan.field ?? "");
  const navigate = useNavigate();
  const result = placeFor(answers);
  const answered = SELF_RATING.filter((q) => answers[q.id]).length;
  const steps = result ? firstSteps(result.level, field || null) : [];
  const level = result ? levelById.get(result.level)! : null;

  const showCourses = () => {
    if (!result) return;
    plan.setLevel(result.level);
    plan.setField(field || null);
    navigate(`/learn?level=${result.level}${field ? `&field=${encodeURIComponent(field)}` : ""}`);
  };

  return (
    <>
      <header className="page-head">
        <h1 className="display-s">Find your AI level</h1>
        <p className="body-l muted measure">
          Five questions and your field, about a minute. You'll get your level on the course and certification roadmap and the courses to start
          with. Nothing is sent anywhere.
        </p>
        {plan.level && (
          <p className="label-l progress-note">
            <Icon name="bookmark" filled size={20} />
            Your level: {levelById.get(plan.level)!.name}
            {plan.field ? `, ${plan.field}` : ""}. <Link to="/learn">See your courses</Link>
          </p>
        )}
        <HubLinks pages={[HUB_PAGES.start, HUB_PAGES.courses]} />
      </header>

      <section className="section" aria-labelledby="find-h" style={{ marginTop: 32 }}>
        <h2 id="find-h" className="visually-hidden">
          The questions
        </h2>
        <ol className="start-questions">
          {SELF_RATING.map((q) => (
            <li key={q.id} className="start-question">
              <p className="title-s" id={`q-${q.id}`}>
                {q.question}
              </p>
              <Segmented<Answer> label={q.question} value={(answers[q.id] ?? "") as Answer} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} options={OPTIONS} />
            </li>
          ))}
          <li className="start-question">
            <label className="title-s" htmlFor="start-field">
              Your field, if there's one you're aiming for
            </label>
            <select id="start-field" className="start-select" value={field} onChange={(e) => setFieldDraft(e.target.value)}>
              <option value="">Any field, or not sure yet</option>
              {FIELDS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </li>
        </ol>
        {!result && (
          <p className="body-m muted" aria-live="polite">
            {answered} of {SELF_RATING.length} answered.
          </p>
        )}
        {result && level && (
          <div className="start-result card filled" aria-live="polite">
            <p className="label-l">Your starting point</p>
            <h3 className="headline-s start-level">
              <Bars level={LEVEL_DIFFICULTY[result.level]} />
              {level.name}
            </h3>
            <p className="body-m">{result.reason}</p>
            <p className="title-s">Start with</p>
            <ol className="start-first">
              {steps.map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="title-s">
                    {r.title}
                    <Icon name="open_in_new" size={16} />
                  </a>
                  <span className="body-s muted">
                    {r.provider} · {r.time} · {r.price === "free" ? "Free" : r.cost} · {SIGNAL_LABEL[r.signal]}
                  </span>
                </li>
              ))}
            </ol>
            <p className="body-s muted">Not sure counts as no, so you start lower. You can move up at any time.</p>
            <div className="start-actions">
              <button type="button" className="btn filled state" onClick={showCourses}>
                <Icon name="workspace_premium" />
                Show my courses
              </button>
              <button type="button" className="btn text state" onClick={() => setAnswers({})}>
                Start over
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="remind-h">
        <h2 id="remind-h" className="headline-s">
          A few reminders
        </h2>
        <ul className="start-steps body-l">
          <li>Many courses are free to take but charge for the certificate. Learn free first; pay for the credential that matters for you.</li>
          <li>Use a personal account for AI tools, and don't enter confidential or sensitive USC data into them.</li>
          <li>Course pages and prices change, so check the provider's page before you begin or pay.</li>
        </ul>
        <p className="body-m">
          Wondering what employers want? See <Link to="/learn/careers">Stay relevant with AI</Link>. Share what you learn on the{" "}
          <Link to="/team">AI Team boards</Link>, where every course has its own discussion.
        </p>
      </section>
    </>
  );
}
