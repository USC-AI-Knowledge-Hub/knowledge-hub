import { HubLinks } from "../components/HubLinks";
import { HUB_PAGES } from "../data/mainHub";
import { useEffect, useMemo } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Icon } from "../components/Icon";
import { RoadmapCard } from "../components/RoadmapCard";
import { Segmented } from "../components/Segmented";
import { WavyProgress } from "../components/WavyProgress";
import { Bars } from "../components/Level";
import { TIME_BUCKETS, timeBucket, type TimeBucket } from "../data/courseFacets";
import { FIELDS, LEFT_OUT, LEVELS, PLAN_STEPS, ROADMAP, ROADMAP_CHECKED, WATCH_OUTS, fieldOf, roadmapById, type RoadmapItem, type RoadmapLevel } from "../data/roadmap";
import { longDate } from "../lib/format";
import { usePlan } from "../lib/roadmapPlan";
import { LEVEL_DIFFICULTY } from "../components/RoadmapCard";

type LevelFilter = "all" | "1" | "2" | "3";

/** Courses useful in any field, plus those for the chosen field ("Industry = All plus your field"). */
export const forField = (r: RoadmapItem, field: string | null) => !field || fieldOf(r.topic) === field || r.industry.startsWith("All");

function Plan() {
  const { saved, done, toggleDone, toggleSaved } = usePlan();
  const items = saved.map((id) => roadmapById.get(id)).filter((r): r is RoadmapItem => !!r);
  if (!items.length) return null;
  const finished = items.filter((r) => done.includes(r.id)).length;
  const exams = items.filter((r) => r.signal === "exam").length;
  return (
    <section className="rm-plan" aria-labelledby="plan-h">
      <div className="rm-plan-head">
        <h2 id="plan-h" className="title-l">
          My plan
        </h2>
        <span className="label-l">
          {finished} of {items.length} finished
        </span>
      </div>
      <WavyProgress value={finished / items.length} label={`${finished} of ${items.length} courses finished`} />
      <ul className="rm-plan-list">
        {[...items]
          .sort((a, b) => a.level - b.level)
          .map((r) => (
            <li key={r.id} className={`rm-plan-item${done.includes(r.id) ? " done" : ""}`}>
              <input type="checkbox" checked={done.includes(r.id)} onChange={() => toggleDone(r.id)} aria-label={`Finished ${r.title}`} />
              <Bars level={LEVEL_DIFFICULTY[r.level]} />
              <a className="rm-plan-name body-m" href={`#course-${r.id}`}>
                {r.title}
              </a>
              <button type="button" className="icon-btn state" aria-label={`Take ${r.title} off my plan`} onClick={() => toggleSaved(r.id)}>
                <Icon name="close" size={20} />
              </button>
            </li>
          ))}
      </ul>
      <p className="rm-plan-tip body-s muted">
        {exams
          ? "Your plan includes a proctored exam: book it once the free courses are done, and pair it with a project you can show."
          : "Add one proctored exam that fits your field or the jobs you want. It carries the most weight with employers."}{" "}
        Your plan stays in this browser.
      </p>
    </section>
  );
}

/**
 * Courses and certifications: the program's roadmap of AI courses and credentials, by level, with filters for
 * your field, cost, proctored exams and what job postings ask for. Visitors build a plan and tick courses off.
 */
export function Roadmap() {
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  // A link to one course (#course-<id>, from the home page or a board) scrolls to its card once the page has drawn.
  useEffect(() => {
    if (!hash.startsWith("#course-")) return;
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" }), 50);
    return () => clearTimeout(t);
  }, [hash]);
  const { level: myLevel, field: myField, setLevel, setField } = usePlan();
  const levelParam = params.get("level");
  const level: LevelFilter = levelParam === "1" || levelParam === "2" || levelParam === "3" ? levelParam : levelParam === "all" ? "all" : myLevel ? (String(myLevel) as LevelFilter) : "all";
  const fieldParam = params.get("field");
  const field = fieldParam !== null ? (FIELDS.includes(fieldParam) ? fieldParam : null) : myField && FIELDS.includes(myField) ? myField : null;
  // Price: "free", "learn" (free to learn, a certificate may cost) or "paid". The older ?free=1 means "learn".
  const priceParam = params.get("price") ?? (params.get("free") === "1" ? "learn" : null);
  const price = priceParam === "free" || priceParam === "learn" || priceParam === "paid" ? priceParam : null;
  const time = TIME_BUCKETS.some((b) => b.id === params.get("time")) ? (params.get("time") as TimeBucket) : null;
  const exam = params.get("exam") === "1";
  const jobs = params.get("jobs") === "1";

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const shown = useMemo(
    () =>
      ROADMAP.filter(
        (r) =>
          (level === "all" || r.level === Number(level)) &&
          forField(r, field) &&
          (!price || (price === "learn" ? r.price !== "paid" : r.price === price)) &&
          (!time || timeBucket(r) === time) &&
          (!exam || r.signal === "exam") &&
          (!jobs || !!r.jobs),
      ),
    [level, field, price, time, exam, jobs],
  );
  const filtered = level !== "all" || field || price || time || exam || jobs;

  return (
    <>
      <header className="page-head">
        <h1 className="display-s">AI courses and certifications</h1>
        <p className="body-l muted measure">
          The courses and credentials worth your time, from a free first course to the exams employers ask for. Pick your level, add your field, and
          build a plan you can finish.
        </p>
        <p className="rm-head-links">
          <Link to="/start" className="btn filled sm state">
            <Icon name="explore" size={18} />
            Find your level
          </Link>{" "}
          <Link to="/learn/careers" className="btn tonal sm state">
            <Icon name="work" size={18} />
            What employers ask for
          </Link>
        </p>
        <p className="body-s muted">
          Last checked {longDate(ROADMAP_CHECKED)}. Prices, exam codes and offers change, so confirm on the provider's page before you pay.
        </p>
        <HubLinks pages={[HUB_PAGES.courses, HUB_PAGES.start]} />
      </header>

      <section className="section" aria-labelledby="steps-h" style={{ marginTop: 32 }}>
        <h2 id="steps-h" className="headline-s section-head">
          Build your plan in four steps
        </h2>
        <ol className="rm-steps">
          {PLAN_STEPS.map((s) => (
            <li key={s.title} className="rm-step">
              <h3 className="title-m">{s.title}</h3>
              <p className="body-m muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="section" style={{ marginTop: 32 }}>
        <Plan />
      </div>

      <section className="section" aria-labelledby="list-h" style={{ marginTop: 32 }}>
        <h2 id="list-h" className="visually-hidden">
          The roadmap
        </h2>
        <div className="rm-filters" role="group" aria-label="Filter the roadmap">
          <div className="rm-filter-row">
            <Segmented<LevelFilter>
              label="Level"
              value={level}
              onChange={(v) => {
                set("level", v);
                setLevel(v === "all" ? null : (Number(v) as RoadmapLevel));
              }}
              options={[
                { value: "all", label: "All levels" },
                ...LEVELS.map((l) => ({
                  value: String(l.id) as LevelFilter,
                  label: (
                    <>
                      <Bars level={LEVEL_DIFFICULTY[l.id]} />
                      {l.name}
                    </>
                  ),
                })),
              ]}
            />
            <label className="rm-field label-l">
              Your field
              <select
                value={field ?? ""}
                onChange={(e) => {
                  set("field", e.target.value || "any");
                  setField(e.target.value || null);
                }}
              >
                <option value="">Any field</option>
                {FIELDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="rm-filter-row">
            <label className="rm-field label-l">
              Time
              <select value={time ?? ""} onChange={(e) => set("time", e.target.value || null)}>
                <option value="">Any length</option>
                {TIME_BUCKETS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="rm-field label-l">
              Price
              <select
                value={price ?? ""}
                onChange={(e) => {
                  const next = new URLSearchParams(params);
                  next.delete("free");
                  if (e.target.value) next.set("price", e.target.value);
                  else next.delete("price");
                  setParams(next, { replace: true, preventScrollReset: true });
                }}
              >
                <option value="">Any price</option>
                <option value="free">Free, certificate included</option>
                <option value="learn">Free to learn</option>
                <option value="paid">Paid</option>
              </select>
            </label>
          </div>
          <div className="chip-row" aria-label="Only show">
            <button type="button" className="chip state" aria-pressed={exam} onClick={() => set("exam", exam ? null : "1")}>
              <Icon name={exam ? "check" : "verified"} />
              Proctored exams
            </button>
            <button type="button" className="chip state" aria-pressed={jobs} onClick={() => set("jobs", jobs ? null : "1")}>
              <Icon name={jobs ? "check" : "work"} />
              Named in job postings
            </button>
          </div>
          <p className="rm-count body-s muted" role="status">
            {shown.length} of {ROADMAP.length} courses and certifications{field ? `, for any field plus ${field}` : ""}.
            {filtered && (
              <>
                {" "}
                <button
                  type="button"
                  className="btn text sm state"
                  onClick={() => {
                    setParams({ level: "all", field: "any" }, { replace: true, preventScrollReset: true });
                    setLevel(null);
                    setField(null);
                  }}
                >
                  Show everything
                </button>
              </>
            )}
          </p>
        </div>

        {LEVELS.map((l) => {
          const list = shown.filter((r) => r.level === l.id);
          if (!list.length) return null;
          return (
            <section key={l.id} className="rm-level" aria-labelledby={`level-${l.id}-h`} id={`level-${l.id}`}>
              <div className="rm-level-head">
                <h2 id={`level-${l.id}-h`} className="headline-s">
                  {l.name}
                </h2>
                <span className="body-m muted">
                  {l.who}. {list.length} {list.length === 1 ? "pick" : "picks"}.
                </span>
              </div>
              <div className="rm-grid">
                {list.map((r) => (
                  <RoadmapCard key={r.id} item={r} />
                ))}
              </div>
            </section>
          );
        })}
        {!shown.length && (
          <div className="empty">
            <Icon name="filter_alt_off" size={32} />
            <p className="title-m">Nothing matches all of those</p>
            <button type="button" className="btn tonal sm state" onClick={() => setParams({ level: "all", field: "any" }, { replace: true, preventScrollReset: true })}>
              Show everything
            </button>
          </div>
        )}
      </section>

      <section className="section rm-notes" aria-label="Before you start">
        <div className="rm-note">
          <h2 className="title-l">Watch-outs</h2>
          <ul className="body-m">
            {WATCH_OUTS.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
        <div className="rm-note">
          <h2 className="title-l">Left out on purpose</h2>
          <ul className="body-m">
            {LEFT_OUT.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
