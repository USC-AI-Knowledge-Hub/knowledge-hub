import { Link } from "react-router";
import { Icon } from "../components/Icon";
import { Ladder } from "../components/Ladder";
import { TrendCard } from "../components/TrendCard";
import { VideoCard } from "../components/VideoCard";
import { faqs } from "../data/faq";
import { moduleById, paths } from "../data/learn";
import { useCatalog } from "../lib/catalogStore";
import { useFeed } from "../lib/feed";
import { longDate, minutesLabel } from "../lib/format";
import { useProgress } from "../lib/progress";
import { SHAPES } from "../lib/shapes";
import { WavyProgress } from "../components/WavyProgress";
import { taskColor } from "../lib/watchMap";
import { Level } from "../components/Level";
import { LEVELS, itemsAt } from "../data/roadmap";
import { EXAMPLE_RESUME, FEATURED, FIELD_TILES, ROADMAP_STATS, WHY } from "../data/landing";

/** Matches RoadmapCard's mapping; kept here so the home page doesn't load the card's styles. */
const LEVEL_DIFFICULTY = { 1: "beginner", 2: "intermediate", 3: "advanced" } as const;

const PATH_SHAPES = [SHAPES.cookie9, SHAPES.clover4, SHAPES.sunny, SHAPES.cookie6];

const HELP = [
  { to: "/learn/careers", icon: "work", title: "Stay relevant", text: "What employers ask for, and six habits that make AI a real assistant, not a gimmick." },
  { to: "/offline/assistant", icon: "lock", title: "Private assistant", text: "Draft, summarize, plan your week and practice interviews with AI that runs on your device." },
  { to: "/prompts", icon: "edit_note", title: "Prompts that work", text: "Copyable prompts for studying, writing, research and code, each with what to check." },
  { to: "/ai-use", icon: "rule", title: "Using AI in your coursework", text: "What's usually fine, how to disclose it, and how to cite it in APA, MLA or Chicago." },
] as const;

export function Home() {
  const { feed, today, trends } = useFeed();
  const { isDone } = useProgress();
  const videos = feed?.videos ?? [];
  const picks = (today.length ? today : [...videos].sort((a, b) => b.score - a.score)).slice(0, 3);
  const catalog = useCatalog();

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1 className="display-l">Put AI on your resume, whatever your major.</h1>
          <p className="body-l muted measure">
            Employers now name AI skills in postings for marketing, finance, HR, healthcare and law, not just tech. Earn a credential they
            recognize, learn to use AI as a real assistant, and show proof you can.
          </p>
          <div className="hero-actions">
            <Link to="/start" className="btn filled state">
              <Icon name="explore" />
              Find your level
            </Link>
            <Link to="/learn" className="btn tonal state">
              <Icon name="workspace_premium" />
              Browse courses and certifications
            </Link>
          </div>
          <ul className="home-stats" aria-label="The roadmap in numbers">
            <li>
              <strong className="headline-s">{ROADMAP_STATS.total}</strong>
              <span className="body-s muted">courses and certifications</span>
            </li>
            <li>
              <strong className="headline-s">{ROADMAP_STATS.free}</strong>
              <span className="body-s muted">free to learn</span>
            </li>
            <li>
              <strong className="headline-s">{ROADMAP_STATS.exams}</strong>
              <span className="body-s muted">proctored exams</span>
            </li>
            <li>
              <strong className="headline-s">{ROADMAP_STATS.named}</strong>
              <span className="body-s muted">named in job postings</span>
            </li>
          </ul>
        </div>

        <figure className="hero-panel home-resume" aria-labelledby="resume-h">
          <figcaption className="label-l muted">Example: your resume, with AI</figcaption>
          <h2 id="resume-h" className="title-l">
            Licenses and certifications
          </h2>
          <ul className="home-resume-list">
            {EXAMPLE_RESUME.map((r) => (
              <li key={r.id}>
                <Icon name={r.signal === "exam" ? "verified" : "workspace_premium"} size={24} />
                <span>
                  <span className="title-s">{r.title}</span>
                  <span className="body-s muted">
                    {r.provider} · {r.signal === "exam" ? "Proctored exam" : "Certificate"}
                    {r.price === "free" ? " · Free" : ""}
                  </span>
                  {r.jobs && <span className="body-s home-resume-jobs">Named in job postings</span>}
                </span>
              </li>
            ))}
          </ul>
          <h2 className="title-l">Projects</h2>
          <ul className="home-resume-list">
            <li>
              <Icon name="timer" size={24} />
              <span>
                <span className="title-s">AI-assisted weekly report</span>
                <span className="body-s muted">Cut a 90-minute task to 25, including checking. Caught and fixed a double-count.</span>
              </span>
            </li>
          </ul>
          <Link to="/learn/careers" className="btn text sm state">
            Why proof matters
            <Icon name="arrow_forward" size={18} />
          </Link>
        </figure>
      </section>

      <section className="section" aria-labelledby="why-h">
        <div className="section-head">
          <div>
            <h2 id="why-h" className="headline-m">
              Why an AI credential matters now
            </h2>
            <p className="body-m muted measure">From the job postings and courses our roadmap tracks.</p>
          </div>
          <Link to="/learn/careers" className="btn text state">
            What employers ask for
          </Link>
        </div>
        <ul className="home-why">
          {WHY.map((w) => (
            <li key={w.title} className="home-why-item">
              <Icon name={w.icon} size={28} />
              <h3 className="title-m">{w.title}</h3>
              <p className="body-m muted">{w.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="field-h">
        <div className="section-head">
          <div>
            <h2 id="field-h" className="headline-m">
              Whatever your field
            </h2>
            <p className="body-m muted measure">Pick yours to see the courses useful anywhere, plus the credentials made for it.</p>
          </div>
        </div>
        <ul className="home-fields">
          {FIELD_TILES.map((f) => (
            <li key={f.field}>
              <Link to={`/learn?level=all&field=${encodeURIComponent(f.field)}`} className="home-field state">
                <span className="title-s">{f.field}</span>
                <span className="body-s muted">
                  {f.own} for {f.field.toLowerCase()} · {f.total} in all
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link to="/learn?level=all&field=any" className="home-field state any">
              <span className="title-s">Any field</span>
              <span className="body-s muted">All {ROADMAP_STATS.total}</span>
            </Link>
          </li>
        </ul>
      </section>

      <section className="section" aria-labelledby="start-courses-h">
        <div className="section-head">
          <div>
            <h2 id="start-courses-h" className="headline-m">
              Courses to start with
            </h2>
            <p className="body-m muted measure">Free first courses to learn, then credentials employers name in their job postings.</p>
          </div>
          <Link to="/learn" className="btn tonal state">
            All {ROADMAP_STATS.total} courses
          </Link>
        </div>
        <ul className="home-courses">
          {FEATURED.map((r) => (
            <li key={r.id}>
              <Link to={`/learn?level=all&field=any#course-${r.id}`} className="home-course card outlined state">
                <span className="home-course-top">
                  <Level level={LEVEL_DIFFICULTY[r.level]} />
                  <span className={`home-chip ${r.signal}`}>{r.signal === "exam" ? "Proctored exam" : "Certificate"}</span>
                  {r.price !== "paid" && <span className="home-chip free">Free to learn</span>}
                </span>
                <span className="title-m">{r.title}</span>
                <span className="body-s muted">
                  {r.provider} · {r.time}
                </span>
                <span className="body-m home-course-why">{r.why}</span>
                {r.jobs && (
                  <span className="body-s home-resume-jobs">
                    <Icon name="work" size={16} /> Named in job postings
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="cert-h">
        <div className="section-head">
          <div>
            <h2 id="cert-h" className="headline-m">
              Pick your level
            </h2>
            <p className="body-m muted measure">Not sure? Five quick questions place you and suggest where to begin.</p>
          </div>
          <Link to="/start" className="btn text state">
            Find your level
          </Link>
        </div>
        <ul className="home-levels">
          {LEVELS.map((l) => {
            const list = itemsAt(l.id);
            const free = list.filter((r) => r.price !== "paid").length;
            const exams = list.filter((r) => r.signal === "exam").length;
            const named = list.filter((r) => r.jobs).length;
            return (
              <li key={l.id}>
                <Link to={`/learn?level=${l.id}`} className="home-level card state">
                  <Level level={LEVEL_DIFFICULTY[l.id]} />
                  <span className="title-l">{l.name}</span>
                  <span className="body-m muted">{l.who}.</span>
                  <span className="home-level-stats body-s">
                    <span>{list.length} picks</span>
                    {free > 0 && <span>{free} free to learn</span>}
                    {exams > 0 && <span>{exams} proctored exams</span>}
                    {named > 0 && <span>{named} named in job postings</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section" aria-labelledby="paths-h">
        <div className="section-head">
          <div>
            <h2 id="paths-h" className="headline-m">
              AI at work
            </h2>
            <p className="body-m muted">Guided lessons on using AI as a real assistant, with a tutor beside you. Your progress stays in this browser.</p>
          </div>
          <Link to="/learn/lessons" className="btn text state">
            All lessons
          </Link>
        </div>
        <div className="paths">
          {paths.map((p, i) => {
            const total = p.steps.reduce((s, st) => s + (moduleById.get(st.module)?.minutes ?? 0), 0);
            const done = p.steps.filter((s) => isDone(s.module)).length;
            return (
              <Link key={p.id} to={`/learn/path/${p.id}`} className={`path-card card state tone-${i}`}>
                <svg className="path-shape" viewBox="0 0 100 100" aria-hidden="true">
                  <path d={PATH_SHAPES[i % PATH_SHAPES.length]} />
                </svg>
                <Icon name={p.icon} className="path-icon" size={32} />
                <span className="label-l path-aud">{p.audience}</span>
                <h3 className="headline-s">{p.title}</h3>
                <p className="body-m">{p.summary}</p>
                <span className="path-foot">
                  <span className="label-m">
                    {p.steps.length} modules, {minutesLabel(total)}
                  </span>
                  {done > 0 && <WavyProgress value={done / p.steps.length} label={`${p.title} progress`} />}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="task-h">
        <div className="section-head">
          <div>
            <h2 id="task-h" className="headline-m">
              What are you trying to do?
            </h2>
            <p className="body-m muted">Start from the job, and we'll show you the tools that fit it.</p>
          </div>
        </div>
        <div className="tasks">
          {catalog.roots.map((c) => (
            <Link key={c.id} to={`/tools?view=list&task=${c.id}`} className={`task state ${taskColor(c.id)}`}>
              <Icon name={c.icon} size={28} />
              <span className="title-s">{c.label}</span>
              <span className="body-s muted">{catalog.toolsIn(c.id).length} tools</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="help-h">
        <div className="section-head">
          <div>
            <h2 id="help-h" className="headline-m">
              Practical help
            </h2>
            <p className="body-m muted">Short tools for the questions people ask first.</p>
          </div>
        </div>
        <div className="help-grid">
          {HELP.map((h) => (
            <Link key={h.to} to={h.to} className="help-card card outlined state">
              <Icon name={h.icon} size={28} />
              <h3 className="title-l">{h.title}</h3>
              <p className="body-m muted">{h.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section home-library" aria-labelledby="lib-h">
        <div className="hero-panel">
          <div className="hero-panel-head">
            <div>
              <h2 id="lib-h" className="title-l">
                The video library today
              </h2>
              <p className="body-s muted">
                {feed?.runDate
                  ? // Counts every video first seen that day, not just the last run's additions.
                    `Updated ${longDate(feed.runDate)}. ${today.length} new, ${videos.length} in total.`
                  : "The first daily update hasn't run yet."}
              </p>
            </div>
            <Link to="/about" className="icon-btn state" aria-label="How videos are chosen">
              <Icon name="info" />
            </Link>
          </div>
          <Ladder videos={videos} runDate={feed?.runDate ?? null} />
          <p className="body-s muted ladder-legend">
            <span className="ladder-dot static" aria-hidden="true" /> grew today. Pick any cell to watch.
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="today-h">
        <div className="section-head">
          <div>
            <h2 id="today-h" className="headline-m">
              {today.length ? "New today" : "Top picks"}
            </h2>
            <p className="body-m muted">
              {today.length
                ? "Picked up by this morning's run and ranked for teaching value, not hype."
                : "The highest-rated videos in the library right now."}
            </p>
          </div>
          <Link to={today.length ? "/watch?new=1" : "/watch"} className="btn text state">
            See all
          </Link>
        </div>
        {picks.length ? (
          <div className="grid cols-videos">
            {picks.map((v) => (
              <VideoCard key={v.id} video={v} isNew={v.firstSeen === feed?.runDate} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <Icon name="schedule" size={32} />
            <p className="title-m">Videos arrive with the first daily run</p>
            <p className="body-m muted measure">
              The pipeline runs every morning in GitHub Actions. Until then, each lesson in Learn has hand-picked videos to start with.
            </p>
            <Link to="/learn" className="btn tonal sm state">
              Go to lessons
            </Link>
          </div>
        )}
      </section>

      {trends.length > 0 && (
        <section className="section" aria-labelledby="trends-h">
          <div className="section-head">
            <div>
              <h2 id="trends-h" className="headline-m">
                What's new in AI
              </h2>
              <p className="body-m muted">Launches, research, talks and news from the last three weeks, official channels first.</p>
            </div>
            <div className="section-links">
              <Link to="/new" className="btn text state">
                What's new on the Hub
              </Link>
              <Link to="/watch?tab=trends" className="btn text state">
                All trends
              </Link>
            </div>
          </div>
          <div className="grid cols-videos">
            {trends.slice(0, 3).map((t) => (
              <TrendCard key={t.id} trend={t} />
            ))}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="faq-h">
        <div className="section-head">
          <div>
            <h2 id="faq-h" className="headline-m">
              Questions people ask about learning AI
            </h2>
            <p className="body-m muted">Quick answers, and where to go next.</p>
          </div>
        </div>
        <div className="faq">
          {faqs.map((f) => (
            <details key={f.q} className="faq-item">
              <summary className="title-m">
                {f.q}
                <Icon name="expand_more" className="faq-chevron" />
              </summary>
              <p className="body-l measure">{f.a}</p>
              <Link to={f.link.to} className="btn text sm state">
                {f.link.label}
              </Link>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
