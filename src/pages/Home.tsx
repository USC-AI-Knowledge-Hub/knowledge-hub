import { Link } from "react-router";
import { Icon } from "../components/Icon";
import { VideoCard } from "../components/VideoCard";
import { faqs } from "../data/faq";
import { moduleById } from "../data/learn";
import { useCatalog } from "../lib/catalogStore";
import { useFeed } from "../lib/feed";
import { longDate } from "../lib/format";
import { ToolMark } from "../components/ToolMark";
import { WelcomeBack } from "../components/WelcomeBack";
import { HubLinks } from "../components/HubLinks";
import { HUB_PAGES } from "../data/mainHub";
import { Level } from "../components/Level";
import { EXAMPLE_RESUME, FEATURED, FIELD_ICONS, FIELD_TILES, ROADMAP_STATS, START_PATHS, STARTER_TOOLS, WHY } from "../data/landing";

/** Matches RoadmapCard's mapping; kept here so the home page doesn't load the card's styles. */
const LEVEL_DIFFICULTY = { 1: "beginner", 2: "intermediate", 3: "advanced" } as const;

/** The featured guide ("A closer look"): the lesson on making AI a real assistant. */
const GUIDE = moduleById.get("ai-assistant");

export function Home() {
  const { feed, today } = useFeed();
  const videos = feed?.videos ?? [];
  const picks = (today.length ? today : [...videos].sort((a, b) => b.score - a.score)).slice(0, 3);
  const catalog = useCatalog();
  const starters = STARTER_TOOLS.map((s) => ({ ...s, tool: catalog.toolById.get(s.id) })).filter((s) => s.tool);

  return (
    <>
      <section className="hero home-hero">
        <div className="hero-copy">
          <span className="kicker dot">Curiosity starts here</span>
          <h1 className="display-l home-title">
            Learn AI. Use AI. <em>Put it on your resume.</em>
          </h1>
          <p className="body-l muted home-lead">
            Your guide to AI courses, certifications, tools and skills, whatever your major. Employers now name AI skills in postings
            for marketing, finance, HR, healthcare and law, not just tech. Built for students and faculty by a community of curious minds.
          </p>
          <div className="hero-actions">
            <Link to="/start" className="btn filled state">
              Find your level
              <Icon name="arrow_forward" />
            </Link>
            <Link to="/tools" className="btn outlined state">
              Find an AI tool
              <Icon name="north_east" />
            </Link>
          </div>
          <p className="home-values body-s muted">
            <Icon name="verified_user" size={16} />
            <span>Practical learning</span>
            <span aria-hidden="true">·</span>
            <span>Critical thinking</span>
            <span aria-hidden="true">·</span>
            <span>Responsible AI</span>
          </p>
        </div>

        <figure className="home-hero-art">
          <img
            src="/images/home-hero-1200.webp"
            srcSet="/images/home-hero-720.webp 720w, /images/home-hero-1200.webp 1200w"
            sizes="(min-width: 1000px) 560px, 100vw"
            width={1200}
            height={900}
            alt="An ivory sculpture and ruby glass forms in warm sunlight"
            fetchPriority="high"
          />
          <figcaption className="home-hero-note">
            <Icon name="hub" size={22} />
            <span>
              <span className="title-l">Human curiosity. New possibilities.</span>
              <span className="body-s muted">AI is changing work in every field. Let's understand it together.</span>
            </span>
          </figcaption>
        </figure>
      </section>

      <WelcomeBack />

      <ul className="home-stats" aria-label="The course roadmap in numbers">
        <li>
          <strong className="headline-m">{ROADMAP_STATS.total}</strong>
          <span className="body-s muted">courses and certifications</span>
        </li>
        <li>
          <strong className="headline-m">{ROADMAP_STATS.free}</strong>
          <span className="body-s muted">free to learn</span>
        </li>
        <li>
          <strong className="headline-m">{ROADMAP_STATS.exams}</strong>
          <span className="body-s muted">proctored exams</span>
        </li>
        <li>
          <strong className="headline-m">{ROADMAP_STATS.named}</strong>
          <span className="body-s muted">named in job postings</span>
        </li>
      </ul>

      <section className="section" aria-labelledby="start-h">
        <div className="section-head">
          <h2 id="start-h" className="headline-l">
            Where would you like to start?
          </h2>
          <span className="body-s muted home-head-note">
            Choose your own path <Icon name="south" size={16} />
          </span>
        </div>
        <ul className="home-paths">
          {START_PATHS.map((p) => (
            <li key={p.to}>
              <Link to={p.to} className="home-path card">
                <span className="home-path-top">
                  <span className={`home-tile tone-${p.tone}`}>
                    <Icon name={p.icon} size={22} />
                  </span>
                  <Icon name="north_east" size={18} className="muted" />
                </span>
                <span className="headline-s">{p.title}</span>
                <span className="body-s muted">{p.body}</span>
                <span className="home-path-cta label-m">
                  {p.cta}
                  <Icon name="arrow_forward" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section home-why-section" aria-labelledby="why-h">
        <div className="home-why-copy">
          <span className="kicker">Why it matters now</span>
          <h2 id="why-h" className="display-s">
            An AI credential belongs on your resume, whatever your field.
          </h2>
          <ul className="home-why">
            {WHY.map((w) => (
              <li key={w.title} className="home-why-item">
                <Icon name={w.icon} size={22} />
                <span>
                  <h3 className="title-m">{w.title}</h3>
                  <p className="body-m muted">{w.body}</p>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/learn/careers" className="home-link label-l">
            What employers ask for
            <Icon name="arrow_forward" size={18} />
          </Link>
        </div>

        <figure className="home-resume card" aria-labelledby="resume-h">
          <figcaption className="kicker">Example: your resume, with AI</figcaption>
          <h3 id="resume-h" className="headline-s">
            Licenses and certifications
          </h3>
          <ul className="home-resume-list">
            {EXAMPLE_RESUME.map((r) => (
              <li key={r.id}>
                <Icon name={r.signal === "exam" ? "verified" : "workspace_premium"} size={22} />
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
          <h3 className="headline-s">Projects</h3>
          <ul className="home-resume-list">
            <li>
              <Icon name="timer" size={22} />
              <span>
                <span className="title-s">AI-assisted weekly report</span>
                <span className="body-s muted">Cut a 90-minute task to 25, including checking. Caught and fixed a double-count.</span>
              </span>
            </li>
          </ul>
        </figure>
      </section>

      <section className="section" aria-labelledby="start-courses-h">
        <div className="section-head">
          <div>
            <h2 id="start-courses-h" className="headline-l">
              Courses to start with
            </h2>
            <p className="body-m muted measure">Free first courses to learn, then credentials employers name in their job postings.</p>
          </div>
          <Link to="/learn" className="home-link label-l">
            All {ROADMAP_STATS.total} courses
            <Icon name="arrow_forward" size={18} />
          </Link>
        </div>
        <ul className="home-courses">
          {FEATURED.map((r) => (
            <li key={r.id}>
              <Link to={`/learn?level=all&field=any#course-${r.id}`} className="home-course card">
                <span className="home-course-top">
                  <Level level={LEVEL_DIFFICULTY[r.level]} />
                  <span className={`home-chip ${r.signal}`}>{r.signal === "exam" ? "Proctored exam" : "Certificate"}</span>
                  {r.price !== "paid" && <span className="home-chip free">Free to learn</span>}
                </span>
                <span className="headline-s">{r.title}</span>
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
        <div className="home-by-field">
          <h3 id="field-h" className="title-m">
            Or browse by field
          </h3>
          <p className="body-s muted">Courses useful anywhere, plus the credentials made for yours.</p>
          <ul className="home-fields">
            {FIELD_TILES.map((f) => (
              <li key={f.field}>
                <Link
                  to={`/learn?level=all&field=${encodeURIComponent(f.field)}`}
                  className="home-field"
                  aria-label={`${f.field}: ${f.own} for ${f.field.toLowerCase()}, ${f.total} in all`}
                >
                  <Icon name={FIELD_ICONS[f.field] ?? "work"} size={18} />
                  <span className="label-l">{f.field}</span>
                  <span className="body-s muted">{f.total}</span>
                  <Icon name="north_east" size={14} className="muted" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="task-h">
        <div className="section-head">
          <div>
            <h2 id="task-h" className="headline-l">
              The right tool for your next idea
            </h2>
            <p className="body-m muted">Start with what you want to do. We'll help you explore.</p>
          </div>
          <Link to="/tools" className="home-link label-l">
            Explore the tool finder
            <Icon name="arrow_forward" size={18} />
          </Link>
        </div>
        <ul className="home-tools">
          {starters.map(({ id, job, tool }) => (
            <li key={id}>
              <Link to={`/tools/${id}`} className="home-tool card">
                <ToolMark tool={tool!} size={32} />
                <span>
                  <span className="title-s">{tool!.name}</span>
                  <span className="body-s muted">{job}</span>
                </span>
                <Icon name="north_east" size={16} className="muted" />
              </Link>
            </li>
          ))}
        </ul>
        <p className="body-s muted home-note">Starter selection. Check current features, pricing and USC access with the provider.</p>
        <h3 className="title-m home-tasks-h">Or start from the job</h3>
        <div className="home-tasks">
          {catalog.roots.map((c) => (
            <Link key={c.id} to={`/tools?view=list&task=${c.id}`} className="home-task">
              <Icon name={c.icon} size={18} />
              <span className="label-l">{c.label}</span>
              <span className="body-s muted">{catalog.toolsIn(c.id).length} tools</span>
            </Link>
          ))}
        </div>
      </section>

      {GUIDE && (
        <section className="section" aria-labelledby="guide-h">
          <div className="section-head">
            <h2 className="headline-l">A closer look</h2>
            <Link to="/learn/lessons" className="home-link label-l">
              Browse AI at work lessons
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>
          <article className="home-guide">
            <img
              src="/images/home-guide-1200.webp"
              srcSet="/images/home-guide-720.webp 720w, /images/home-guide-1200.webp 1200w"
              sizes="(min-width: 1000px) 640px, 100vw"
              width={1200}
              height={675}
              loading="lazy"
              alt="A notebook with data diagrams beside a red glass cube and silver sphere"
            />
            <div className="home-guide-copy">
              <span className="kicker">Featured lesson · AI at work</span>
              <h3 id="guide-h" className="display-s">
                Make AI an assistant. Not a gimmick.
              </h3>
              <p className="body-m muted">{GUIDE.why}</p>
              <p className="home-guide-meta body-s muted">
                <span>
                  <Icon name="schedule" size={16} /> {GUIDE.minutes} min lesson
                </span>
                <span>{GUIDE.summary}</span>
              </p>
              <Link to={`/learn/${GUIDE.id}`} className="home-link label-l accent">
                {GUIDE.title}
                <Icon name="arrow_forward" size={18} />
              </Link>
            </div>
          </article>
        </section>
      )}

      <section className="section home-reality" aria-labelledby="reality-h">
        <Icon name="shield" size={36} />
        <div>
          <span className="kicker">AI reality check</span>
          <h2 id="reality-h" className="display-s">
            Powerful doesn't mean perfect.
          </h2>
          <p className="body-m">Learn what AI gets wrong, and how to catch it. A little skepticism goes a long way.</p>
        </div>
        <div className="home-reality-actions">
          <Link to="/learn/limits" className="btn outlined state">
            Think critically
            <Icon name="arrow_forward" />
          </Link>
          <a href={HUB_PAGES.realityCheck.url} target="_blank" rel="noopener" className="home-reality-more label-l">
            See the Fellows' reality checks
            <Icon name="north_east" size={16} />
          </a>
        </div>
      </section>

      <section className="section home-community" aria-labelledby="team-h">
        <div>
          <span className="kicker">Student-powered. Community-minded.</span>
          <h2 id="team-h" className="display-s">
            Your curiosity could help the whole campus.
          </h2>
          <p className="body-m muted measure">
            Every course on the roadmap has a discussion board. Share what worked, ask before you pay for an exam, and recommend the
            videos that taught you most. No account needed.
          </p>
        </div>
        <Link to="/team" className="btn outlined state">
          Join the AI Team
          <Icon name="north_east" />
        </Link>
        <HubLinks
          title="Part of the USC AI Knowledge Hub"
          pages={[HUB_PAGES.home, HUB_PAGES.start, HUB_PAGES.tools, HUB_PAGES.trends, HUB_PAGES.engineering, HUB_PAGES.education, HUB_PAGES.community, HUB_PAGES.priceSchool]}
        />
      </section>

      <section className="section" aria-labelledby="today-h">
        <div className="section-head">
          <div>
            <h2 id="today-h" className="headline-l">
              {today.length ? "New today" : "Top picks"}
            </h2>
            <p className="body-m muted">
              {feed?.runDate
                ? // Counts every video first seen that day, not just the last run's additions.
                  `From the video library, updated ${longDate(feed.runDate)}: ${today.length} new, ${videos.length} in total, ranked for teaching value, not hype.`
                : "The highest-rated videos in the library right now."}
            </p>
          </div>
          <div className="section-links">
            <Link to="/new" className="home-link label-l">
              What's new on the Hub
            </Link>
            <Link to={today.length ? "/watch?new=1" : "/watch"} className="home-link label-l">
              All videos
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>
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
            <Link to="/learn/lessons" className="btn tonal sm state">
              Go to lessons
            </Link>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="faq-h">
        <div className="section-head">
          <div>
            <h2 id="faq-h" className="headline-l">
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
