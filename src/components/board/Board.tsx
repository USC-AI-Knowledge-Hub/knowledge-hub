import { useCallback, useEffect, useMemo, useState } from "react";
import { Segmented } from "../Segmented";
import { Icon } from "../Icon";
import { Composer } from "./Composer";
import { PostItem, type PostActions } from "./PostItem";
import { identity } from "../../lib/board/identity";
import type { BoardStore, Post } from "../../lib/board/store";
import type { BoardDef } from "../../data/team";

type Sort = "new" | "old" | "top";

const score = (p: Post) => Object.values(p.reactions).reduce((a, b) => a + b, 0);
const DAY = 86_400_000;

/**
 * Badges a topic earns from the conversation itself, so they need nothing extra in the database:
 * the most-reacted topic, a new one, and whether a question has an answer yet.
 */
export function postBadges(post: Post, replies: Post[], best: string | null, now = Date.now()): { id: string; label: string; icon: string }[] {
  const out: { id: string; label: string; icon: string }[] = [];
  if (post.id === best) out.push({ id: "helpful", label: "Most helpful", icon: "workspace_premium" });
  if (now - Date.parse(post.createdAt) < DAY) out.push({ id: "new", label: "New", icon: "fiber_new" });
  if (post.topic === "questions" || post.topic === "help") {
    out.push(replies.length ? { id: "answered", label: replies.length === 1 ? "1 answer" : `${replies.length} answers`, icon: "check_circle" } : { id: "open", label: "Needs an answer", icon: "help" });
  }
  return out;
}

/** One tool's board: a box to post, the topic filter, and the conversation. */
export function Board({ store, board, topic, onTopic }: { store: BoardStore; board: BoardDef; topic: string | null; onTopic: (id: string | null) => void }) {
  const TOPICS = board.topics;
  const me = useMemo(() => identity(), []);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [composeTopic, setComposeTopic] = useState<string>(topic ?? TOPICS[0].id);
  const [composing, setComposing] = useState(false);
  const [reacted, setReacted] = useState(() => me.reacted());
  const [reported, setReported] = useState(() => me.reported());
  const [name, setName] = useState(() => me.name());

  const load = useCallback(async () => {
    try {
      setPosts(await store.list(board.id, topic ?? undefined));
      setLoadError("");
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, [store, board.id, topic]);

  useEffect(() => {
    setPosts(null);
    void load();
    if (!store.shared) return;
    const t = setInterval(() => {
      if (!document.hidden) void load();
    }, store.refreshMs ?? 30_000);
    return () => clearInterval(t);
  }, [load, store]);
  useEffect(() => {
    if (topic) setComposeTopic(topic);
  }, [topic]);

  const actions: PostActions = {
    mine: (id) => posts?.find((p) => p.id === id)?.mine ?? me.keyFor(id) !== undefined,
    reacted,
    reported,
    name,
    react: async (id, emoji) => {
      const on = await store.react(id, emoji);
      const next = new Set(reacted);
      if (on) next.add(`${id}:${emoji}`);
      else next.delete(`${id}:${emoji}`);
      setReacted(next);
      me.setReacted(next);
      await load();
    },
    report: async (id) => {
      await store.report(id);
      const next = new Set(reported).add(id);
      setReported(next);
      me.setReported(next);
      await load();
    },
    edit: async (id, body) => {
      await store.edit(id, body);
      await load();
    },
    remove: async (id) => {
      await store.remove(id);
      await load();
    },
    reply: async (parent, n, body) => {
      await store.post({ board: board.id, topic: parent.topic, parentId: parent.id, name: n, body });
      me.setName(n.trim());
      setName(n.trim());
      await load();
    },
  };

  const { topLevel, repliesOf, best } = useMemo(() => {
    const all = posts ?? [];
    const byParent = new Map<string, Post[]>();
    for (const p of all) if (p.parentId) byParent.set(p.parentId, [...(byParent.get(p.parentId) ?? []), p]);
    // A deleted post only shows as a stub while replies still hang from it; a deleted reply never shows.
    const live = new Set(all.filter((p) => p.parentId && !p.deleted).map((p) => p.parentId));
    for (const [id, list] of byParent) byParent.set(id, list.filter((r) => !r.deleted));
    const tops = all.filter((p) => !p.parentId && (!p.deleted || live.has(p.id)));
    const dir = sort === "old" ? 1 : -1;
    tops.sort((a, b) => (sort === "top" ? score(b) - score(a) || b.createdAt.localeCompare(a.createdAt) : dir * a.createdAt.localeCompare(b.createdAt)));
    // The most helpful topic: the most reactions, at least two, and no tie.
    const ranked = tops.filter((p) => !p.deleted).map((p) => [p.id, score(p)] as const).sort((a, b) => b[1] - a[1]);
    const best = ranked[0] && ranked[0][1] >= 2 && (ranked[1]?.[1] ?? -1) < ranked[0][1] ? ranked[0][0] : null;
    return { topLevel: tops, repliesOf: (id: string) => byParent.get(id) ?? [], best };
  }, [posts, sort]);

  const hint = TOPICS.find((t) => t.id === (topic ?? composeTopic))?.hint ?? "Your post";
  return (
    <div className="board">
      <div className="board-toolbar">
        <div className="board-topics" role="group" aria-label="Topic">
          <button type="button" className="chip state" aria-pressed={topic === null} onClick={() => onTopic(null)}>
            All topics
          </button>
          {TOPICS.map((t) => (
            <button key={t.id} type="button" className="chip state" aria-pressed={topic === t.id} onClick={() => onTopic(t.id)}>
              <Icon name={t.icon} size={16} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {!store.shared && (
        <p className="board-note body-s">
          <Icon name="info" size={18} /> This board isn't connected to the shared database yet, so posts stay on this device and nobody else sees them.
        </p>
      )}

      <section className={`board-new ${composing ? "open" : ""}`} aria-labelledby="board-new-h">
        <h2 id="board-new-h" className="visually-hidden">
          Start a topic
        </h2>
        {!composing ? (
          <button type="button" className="board-start" onClick={() => setComposing(true)}>
            <span className="board-start-avatar" aria-hidden="true">
              {(name || "?").slice(0, 1).toUpperCase()}
            </span>
            <span className="board-start-text">Start a topic: {hint.charAt(0).toLowerCase() + hint.slice(1)}</span>
            <span className="btn sm filled board-start-cta" aria-hidden="true">
              <Icon name="edit" size={16} />
              Post
            </span>
          </button>
        ) : (
          <>
            {topic === null && (
              <div className="board-field board-field-inline">
                <label htmlFor="board-topic" className="label-l">
                  Topic
                </label>
                <select id="board-topic" value={composeTopic} onChange={(e) => setComposeTopic(e.target.value)}>
                  {TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Composer
              initialName={name}
              label={hint}
              submitLabel="Post"
              autoFocus
              rows={3}
              onCancel={() => setComposing(false)}
              onSubmit={async (n, body) => {
                await store.post({ board: board.id, topic: topic ?? composeTopic, parentId: null, name: n, body });
                me.setName(n.trim());
                setName(n.trim());
                setComposing(false);
                await load();
              }}
            />
          </>
        )}
      </section>

      <section className="board-list" aria-labelledby="board-list-h">
        <div className="board-list-head">
          <h2 id="board-list-h" className="title-m">
            {posts ? `${topLevel.length} ${topLevel.length === 1 ? "topic" : "topics"}` : "Topics"}
          </h2>
          <Segmented<Sort>
            label="Sort"
            value={sort}
            onChange={setSort}
            options={[
              { value: "new", label: "Newest" },
              { value: "old", label: "Oldest" },
              { value: "top", label: "Top" },
            ]}
          />
        </div>

        {loadError && (
          <p role="alert" className="board-error body-m">
            <Icon name="error" size={18} /> {loadError}{" "}
            <button type="button" className="btn text sm state" onClick={() => void load()}>
              Try again
            </button>
          </p>
        )}
        {!posts && !loadError && <p className="body-m muted">Loading…</p>}
        {posts && topLevel.length === 0 && !loadError && <p className="body-m board-empty">No topics here yet. Start the first one above.</p>}
        {topLevel.map((p) => (
          <PostItem key={p.id} post={p} replies={repliesOf(p.id)} actions={actions} showTopic={topic === null} badges={postBadges(p, repliesOf(p.id), best)} />
        ))}
      </section>
    </div>
  );
}
