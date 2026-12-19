import { HubLinks } from "../components/HubLinks";
import { HUB_PAGES } from "../data/mainHub";
import { Link, useSearchParams } from "react-router";
import { Icon } from "../components/Icon";
import { Level } from "../components/Level";
import { WavyProgress } from "../components/WavyProgress";
import { moduleById, modules, paths } from "../data/learn";
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty, type Module } from "../data/types";
import { minutesLabel } from "../lib/format";
import { useProgress } from "../lib/progress";

function ModuleTile({ m, done }: { m: Module; done: boolean }) {
  return (
    <Link to={`/learn/${m.id}`} className={`module-tile card state ${done ? "done" : ""}`}>
      <div className="module-tile-top">
        <Level level={m.difficulty} />
        <span className="label-m muted">{minutesLabel(m.minutes)}</span>
        {done && (
          <span className="module-done label-m">
            <Icon name="check_circle" filled size={18} />
            Done
          </span>
        )}
      </div>
      <h3 className="title-l">{m.title}</h3>
      <p className="body-m muted">{m.summary}</p>
    </Link>
  );
}

/**
 * AI at work: the site's own lessons and learning paths, about using AI as a real assistant for study and work
 * rather than as a novelty. Each lesson has a guided version with the tutor beside it.
 */
export function Lessons() {
  const { isDone, done } = useProgress();
  const [params, setParams] = useSearchParams();
  const level = params.get("level") as Difficulty | null;
  const show = (track: Module["track"]) => modules.filter((m) => m.track === track && (!level || m.difficulty === level));

  return (
    <>
      <header className="page-head">
        <h1 className="display-s">AI at work</h1>
        <p className="body-l muted measure">
          Short, practical lessons on making AI a real assistant: what to hand it, how to brief it, and how to check what comes back. Each lesson
          answers three questions: what is it, why does it matter to me, and how do I use it. Follow a path, or pick any lesson on its own.
        </p>
        <p className="body-m">
          <Link to="/learn" className="btn tonal sm state">
            <Icon name="workspace_premium" size={18} />
            Courses and certifications
          </Link>{" "}
          <Link to="/ai-use" className="btn outlined sm state">
            <Icon name="rule" size={18} />
            Using AI in your coursework
          </Link>
        </p>
        {done.length > 0 && (
          <p className="label-l progress-note">
            <Icon name="emoji_events" filled size={20} />
            {done.length} of {modules.length} lessons done
          </p>
        )}
        <HubLinks pages={[HUB_PAGES.training, HUB_PAGES.engineering, HUB_PAGES.education]} />
      </header>

      <section className="section" aria-labelledby="lp-h" style={{ marginTop: 40 }}>
        <h2 id="lp-h" className="headline-m section-head">
          Learning paths
        </h2>
        <div className="path-list">
          {paths.map((p) => {
            const complete = p.steps.filter((s) => isDone(s.module)).length;
            const total = p.steps.reduce((s, st) => s + (moduleById.get(st.module)?.minutes ?? 0), 0);
            return (
              <Link key={p.id} to={`/learn/path/${p.id}`} className="path-row card state">
                <span className="path-row-icon">
                  <Icon name={p.icon} size={28} />
                </span>
                <span className="path-row-body">
                  <span className="title-l">{p.title}</span>
                  <span className="body-m muted">{p.summary}</span>
                  <span className="path-row-steps body-s muted">{p.steps.map((s) => moduleById.get(s.module)?.title).join("  ›  ")}</span>
                </span>
                <span className="path-row-meta">
                  <span className="label-m">{minutesLabel(total)}</span>
                  <WavyProgress value={complete / p.steps.length} label={`${p.title}: ${complete} of ${p.steps.length} done`} />
                  <span className="label-m muted">
                    {complete}/{p.steps.length}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="lib-h">
        <div className="section-head">
          <h2 id="lib-h" className="headline-m">
            All lessons
          </h2>
          <div className="chip-row">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                className="chip state"
                aria-pressed={level === d}
                onClick={() => setParams(level === d ? {} : { level: d }, { replace: true, preventScrollReset: true })}
              >
                {level === d && <Icon name="check" />}
                {DIFFICULTY_LABEL[d]}
              </button>
            ))}
          </div>
        </div>
        <h3 className="title-l track-h">AI 101</h3>
        <p className="body-m muted track-sub">How the technology works, and where it breaks.</p>
        <div className="grid cols-auto">
          {show("foundations").map((m) => (
            <ModuleTile key={m.id} m={m} done={isDone(m.id)} />
          ))}
        </div>
        <h3 className="title-l track-h">AI skills</h3>
        <p className="body-m muted track-sub">Practical workflows for study, research, teaching and building.</p>
        <div className="grid cols-auto">
          {show("skills").map((m) => (
            <ModuleTile key={m.id} m={m} done={isDone(m.id)} />
          ))}
        </div>
      </section>
    </>
  );
}
