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
import { LEVELS, ROADMAP, itemsAt } from "../data/roadmap";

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
          <h1 className="display-l">Learn AI. Use AI. Understand what's next.</h1>
          <p className="body-l muted measure">
            AI courses and certifications employers recognize, practical lessons on using AI as a real assistant, honest tool guides, and a
            video library that refreshes every morning.
          </p>
          <div className="hero-actions">
            <Link to="/start" className="btn filled state">
              <Icon name="explore" />
              Find your level
            </Link>
            <Link to="/learn" className="btn tonal state">
              <Icon name="workspace_premium" />
              Courses and certifications
            </Link>
            <Link to="/watch" className="btn outlined state">
              <Icon name="smart_display" />
              Browse videos
            </Link>
          </div>
        </div>

        <div className="hero-panel">
          <div className="hero-panel-head">
            <div>
              <h2 className="title-l">The library today</h2>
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

      <section className="section" aria-labelledby="cert-h">
        <div className="section-head">
          <div>
            <h2 id="cert-h" className="headline-m">
              Earn a credential that counts
            </h2>
            <p className="body-m muted measure">
              {ROADMAP.length} AI courses and certifications, from free first courses to the proctored exams employers ask for. Learn free, then
              add one exam that fits your field.
            </p>
          </div>
          <Link to="/learn/careers" className="btn text state">
            What employers ask for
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
