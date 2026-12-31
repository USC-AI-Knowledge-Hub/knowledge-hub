import { HubLinks } from "../components/HubLinks";
import { HUB_PAGES } from "../data/mainHub";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { Board } from "../components/board/Board";
import { CourseBadges } from "../components/CourseBadges";
import { Icon } from "../components/Icon";
import { PRICES, TIME_BUCKETS, listParam, matches, type CourseFilter } from "../data/courseFacets";
import { FIELDS, LEVELS, roadmapById, type RoadmapItem } from "../data/roadmap";
import { BOARD_GROUPS, DATABASE, TOOLS_BOARD, boardFor, boardsIn, type BoardDef } from "../data/team";
import { makeStore } from "../lib/board/store";
import "../styles/team.css";

const href = (id: string) => `/team?board=${id}`;
const groupOf = (board: BoardDef) => BOARD_GROUPS.find((g) => g.id === board.group);

/** The pop-up for jumping to another board without going back to the list. */
function Switcher({ current }: { current: BoardDef }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn sm outlined state" onClick={() => ref.current?.showModal()} aria-haspopup="dialog">
        <Icon name="swap_horiz" size={18} />
        Switch board
      </button>
      <dialog ref={ref} className="team-dialog" aria-labelledby="team-dialog-h" onClick={(e) => e.target === ref.current && ref.current?.close()}>
        <div className="team-dialog-body">
          <div className="team-dialog-head">
            <h2 id="team-dialog-h" className="title-l">
              Pick a board
            </h2>
            <button type="button" className="icon-btn state" aria-label="Close" onClick={() => ref.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          <div className="team-dialog-scroll">
            <ul className="team-picks">
              <li>
                <Link to={href(TOOLS_BOARD.id)} className="team-pick state" aria-current={current.id === TOOLS_BOARD.id ? "true" : undefined} onClick={() => ref.current?.close()}>
                  <span className="label-l">AI tools</span>
                  <span className="body-s muted">General board</span>
                </Link>
              </li>
            </ul>
            {BOARD_GROUPS.map((g) => (
              <section key={g.id} aria-labelledby={`pick-${g.id}`}>
                <h3 id={`pick-${g.id}`} className="title-s">
                  {g.title}
                </h3>
                <ul className="team-picks">
                  {boardsIn(g.id).map((c) => (
                    <li key={c.id}>
                      <Link to={href(c.id)} className="team-pick state" aria-current={current.id === c.id ? "true" : undefined} onClick={() => ref.current?.close()}>
                        <span className="label-l">{c.title}</span>
                        <span className="body-s muted">{c.provider}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}

/** One board in the list: its name, who runs it, and the course's badges. */
function BoardRow({ board, item }: { board: BoardDef; item?: RoadmapItem }) {
  return (
    <li className="team-row">
      <Link to={href(board.id)} className="team-row-link">
        <span className="team-row-text">
          <span className="title-s team-row-title">{board.title}</span>
          <span className="body-s muted">{board.provider}</span>
        </span>
        {item ? <CourseBadges item={item} level={false} /> : <span className="cb-row" />}
        <Icon name="chevron_right" size={20} className="team-row-go" />
      </Link>
    </li>
  );
}

/** A labelled group of toggle chips for one filter. */
function ChipGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="tf-group" role="group" aria-label={label}>
      <span className="label-m tf-label">{label}</span>
      <div className="tf-chips">{children}</div>
    </div>
  );
}

/** Every board, filtered by the course's level, time, price, type and field. */
function BoardIndex() {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const levelRaw = Number(params.get("level"));
  const filter: Required<CourseFilter> = {
    q: params.get("q") ?? "",
    level: levelRaw === 1 || levelRaw === 2 || levelRaw === 3 ? levelRaw : null,
    times: listParam(params.get("time"), TIME_BUCKETS),
    prices: listParam(params.get("price"), PRICES),
    type: params.get("type") === "exam" || params.get("type") === "certificate" ? (params.get("type") as "exam" | "certificate") : null,
    field: FIELDS.includes(params.get("field") ?? "") ? params.get("field") : null,
    jobs: params.get("jobs") === "1",
  };
  /** Facts only roadmap courses have: with any of these set, boards without them (tools, earlier courses) step aside. */
  const faceted = !!(filter.level || filter.times.length || filter.prices.length || filter.type || filter.field || filter.jobs);
  const active = faceted || !!filter.q.trim();
  const count = [filter.level, filter.type, filter.field, filter.jobs || null].filter(Boolean).length + filter.times.length + filter.prices.length;

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const toggleIn = (key: string, list: readonly string[], id: string) => set(key, (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]).join(",") || null);
  const q = filter.q.trim().toLowerCase();
  const textMatch = (b: BoardDef) => !q || `${b.title} ${b.provider ?? ""}`.toLowerCase().includes(q);

  const groups = BOARD_GROUPS.map((g) => ({
    g,
    rows: boardsIn(g.id)
      .map((b) => ({ b, item: roadmapById.get(b.id) }))
      .filter(({ b, item }) => (item ? matches(item, filter) : !faceted && textMatch(b))),
  })).filter((x) => x.rows.length);
  const showTools = !faceted && textMatch({ ...TOOLS_BOARD, provider: "tools chatgpt claude gemini" });
  const total = groups.reduce((n, x) => n + x.rows.length, 0) + (showTools ? 1 : 0);

  return (
    <div className="team-page">
      <header className="page-head team-hero">
        <h1 className="display-s">AI Team</h1>
        <p className="body-l measure">
          Ask questions and share what you learn. There's a board for every course and certification on the <Link to="/learn">roadmap</Link>, and one for AI
          tools in general. No account needed: just add a name.
        </p>
        <HubLinks pages={[HUB_PAGES.community]} />
      </header>

      <div className="team-layout">
        <aside className={`team-filters ${open ? "open" : ""}`} aria-label="Filter boards">
          <div className="tf-search">
            <Icon name="search" size={18} />
            <label htmlFor="tf-q" className="visually-hidden">
              Search boards
            </label>
            <input id="tf-q" type="search" placeholder="Search boards" value={filter.q} onChange={(e) => set("q", e.target.value || null)} />
          </div>
          <button type="button" className="btn sm outlined state tf-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <Icon name="tune" size={18} />
            Filters{count ? ` (${count})` : ""}
          </button>
          <div className="tf-body">
            <ChipGroup label="Level">
              {LEVELS.map((l) => (
                <button key={l.id} type="button" className="chip state" aria-pressed={filter.level === l.id} onClick={() => set("level", filter.level === l.id ? null : String(l.id))}>
                  {l.name}
                </button>
              ))}
            </ChipGroup>
            <ChipGroup label="Time">
              {TIME_BUCKETS.map((t) => (
                <button key={t.id} type="button" className="chip state" aria-pressed={filter.times.includes(t.id)} onClick={() => toggleIn("time", filter.times, t.id)}>
                  {t.label}
                </button>
              ))}
            </ChipGroup>
            <ChipGroup label="Price">
              {PRICES.map((p) => (
                <button key={p.id} type="button" className="chip state" aria-pressed={filter.prices.includes(p.id)} onClick={() => toggleIn("price", filter.prices, p.id)}>
                  {p.label}
                </button>
              ))}
            </ChipGroup>
            <ChipGroup label="Type">
              {(["certificate", "exam"] as const).map((t) => (
                <button key={t} type="button" className="chip state" aria-pressed={filter.type === t} onClick={() => set("type", filter.type === t ? null : t)}>
                  {t === "exam" ? "Proctored exam" : "Certificate"}
                </button>
              ))}
              <button type="button" className="chip state" aria-pressed={filter.jobs} onClick={() => set("jobs", filter.jobs ? null : "1")}>
                Named in job postings
              </button>
            </ChipGroup>
            <label className="tf-group">
              <span className="label-m tf-label">Field</span>
              <select value={filter.field ?? ""} onChange={(e) => set("field", e.target.value || null)}>
                <option value="">Any field</option>
                {FIELDS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            {active && (
              <button type="button" className="btn text sm state tf-clear" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
                <Icon name="filter_alt_off" size={18} />
                Clear filters
              </button>
            )}
          </div>
        </aside>

        <div className="team-results">
          <p className="body-s muted team-count" role="status">
            {total} {total === 1 ? "board" : "boards"}
            {filter.field ? `, for ${filter.field} plus courses useful in any field` : ""}
          </p>
          {showTools && (
            <section className="team-section" aria-labelledby="team-tools-h">
              <h2 id="team-tools-h" className="title-m team-group-h">
                Tools
              </h2>
              <ul className="team-rows">
                <li className="team-row">
                  <Link to={href(TOOLS_BOARD.id)} className="team-row-link">
                    <span className="team-row-text">
                      <span className="title-s team-row-title">AI tools</span>
                      <span className="body-s muted">Share tools, tips and discoveries</span>
                    </span>
                    <span className="cb-row">
                      <span className="cb">General board</span>
                    </span>
                    <Icon name="chevron_right" size={20} className="team-row-go" />
                  </Link>
                </li>
              </ul>
            </section>
          )}
          {groups.map(({ g, rows }) => (
            <section key={g.id} className="team-section" aria-labelledby={`team-${g.id}-h`}>
              <h2 id={`team-${g.id}-h`} className="title-m team-group-h">
                {g.title}
                <span className="body-s muted"> · {g.note}</span>
              </h2>
              <ul className="team-rows">
                {rows.map(({ b, item }) => (
                  <BoardRow key={b.id} board={b} item={item} />
                ))}
              </ul>
            </section>
          ))}
          {total === 0 && (
            <div className="empty">
              <Icon name="filter_alt_off" size={28} />
              <p className="title-m">No board matches all of those</p>
              <button type="button" className="btn tonal sm state" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
                Clear filters
              </button>
            </div>
          )}
          <p className="body-s muted team-foot">
            Posts are public and show the name you type. Comments are students' own views, not advice from USC. Use a personal account for AI tools, and
            don't share confidential or sensitive USC information.
          </p>
        </div>
      </div>
    </div>
  );
}

/** The facts beside a course's board: what it costs and takes, and more boards at the same level. */
function CourseAside({ board, item }: { board: BoardDef; item?: RoadmapItem }) {
  const related = boardsIn(board.group ?? "")
    .filter((b) => b.id !== board.id)
    .map((b) => ({ b, r: roadmapById.get(b.id) }))
    .sort((x, y) => Number(!!y.r && !!item && y.r.topic === item.topic) - Number(!!x.r && !!item && x.r.topic === item.topic))
    .slice(0, 6);
  return (
    <aside className="board-aside" aria-label="About this course">
      {item && (
        <section className="board-facts card">
          <h2 className="title-m">About the course</h2>
          <dl>
            <div>
              <dt className="label-m">Cost</dt>
              <dd className="body-s">{item.cost}</dd>
            </div>
            <div>
              <dt className="label-m">Time</dt>
              <dd className="body-s">{item.time}</dd>
            </div>
            <div>
              <dt className="label-m">You get</dt>
              <dd className="body-s">{item.credential}</dd>
            </div>
            {item.jobs && (
              <div>
                <dt className="label-m">In job postings</dt>
                <dd className="body-s">{item.jobs}</dd>
              </div>
            )}
          </dl>
          <p className="body-s muted">{item.why}</p>
        </section>
      )}
      {related.length > 0 && (
        <section className="board-related">
          <h2 className="title-s">More {groupOf(board)?.title.toLowerCase() ?? ""} boards</h2>
          <ul>
            {related.map(({ b }) => (
              <li key={b.id}>
                <Link to={href(b.id)}>
                  <span className="label-l">{b.title}</span>
                  <span className="body-s muted">{b.provider}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="body-s muted team-foot">
        Posts are public and show the name you type. Use a personal account for AI tools, and don't share confidential or sensitive USC information. Anyone can
        report a post, and three reports hide it until an editor checks. Posts are students' own views, not advice from USC.
      </p>
    </aside>
  );
}

export function Team() {
  const [params, setParams] = useSearchParams();
  const board = boardFor(params.get("board"));
  const topic = board && board.topics.some((t) => t.id === params.get("topic")) ? params.get("topic") : null;
  const store = useMemo(() => makeStore(DATABASE), []);

  if (!board) return <BoardIndex />;

  const group = groupOf(board);
  const item = roadmapById.get(board.id);
  return (
    <div className="team-page board-page">
      <header className="page-head board-head">
        <div className="board-head-top">
          <Link to="/team" className="board-back label-l state">
            <Icon name="arrow_back" size={18} /> All boards
          </Link>
          <Switcher current={board} />
        </div>
        <h1 className="display-s">{board.title}</h1>
        {board.kind === "course" ? (
          <>
            <p className="body-m muted">
              {board.provider}
              {group && ` · ${group.title}`}
            </p>
            {item && <CourseBadges item={item} time="text" />}
            <div className="board-head-actions">
              {board.url && (
                <a href={board.url} target="_blank" rel="noopener noreferrer" className="btn sm filled state">
                  <Icon name="open_in_new" size={18} />
                  Open the course
                </a>
              )}
              <Link to={`/learn#course-${board.id}`} className="btn sm outlined state">
                See it on the roadmap
              </Link>
            </div>
            <p className="body-s muted">Ask questions, share what you learn and swap resources. Course pages and prices change, so check the link before you begin.</p>
          </>
        ) : (
          <p className="body-m muted measure">Share what's worked, ask questions and trade tips about any AI tool, from ChatGPT to the newest one you've found.</p>
        )}
      </header>
      <div className="board-layout">
        <Board
          key={board.id}
          store={store}
          board={board}
          topic={topic}
          onTopic={(id) => {
            const next = new URLSearchParams(params);
            if (id) next.set("topic", id);
            else next.delete("topic");
            setParams(next, { replace: true, preventScrollReset: true });
          }}
        />
        <CourseAside board={board} item={item} />
      </div>
    </div>
  );
}
