import { Link } from "react-router";
import { loadChats } from "../lib/assistant";
import { moduleById, paths } from "../data/learn";
import { roadmapById } from "../data/roadmap";
import { usePlan } from "../lib/roadmapPlan";
import { useProgress } from "../lib/progress";
import { Icon } from "./Icon";

/**
 * "Pick up where you left off" on the home page: the visitor's course plan, a learning path they've started and
 * their latest private-assistant chat. All of it is read from this browser; with nothing saved it shows nothing.
 */
export function WelcomeBack() {
  const plan = usePlan();
  const { done } = useProgress();
  const cards: { key: string; icon: string; kicker: string; title: string; detail: string; to: string; cta: string }[] = [];

  const saved = plan.saved.map((id) => roadmapById.get(id)).filter((r) => !!r);
  if (saved.length) {
    const next = saved.find((r) => !plan.done.includes(r.id));
    const finished = saved.filter((r) => plan.done.includes(r.id)).length;
    cards.push({
      key: "plan",
      icon: "workspace_premium",
      kicker: "Your course plan",
      title: next ? next.title : "Every course in your plan is done",
      detail: `${finished} of ${saved.length} done${next ? ` · next up, from ${next.provider}` : ". Time to add the next one."}`,
      to: next ? `/learn?level=all&field=any#course-${next.id}` : "/learn",
      cta: next ? "Open your plan" : "Find another",
    });
  }

  const started = paths
    .map((p) => ({ p, left: p.steps.filter((s) => !done.includes(s.module)), total: p.steps.length }))
    .find(({ left, total }) => left.length > 0 && left.length < total);
  if (started) {
    const next = moduleById.get(started.left[0].module);
    cards.push({
      key: "path",
      icon: started.p.icon,
      kicker: started.p.title,
      title: next ? next.title : started.p.title,
      detail: `${started.total - started.left.length} of ${started.total} lessons done`,
      to: `/learn/path/${started.p.id}`,
      cta: "Continue",
    });
  }

  const chat = typeof window === "undefined" ? undefined : loadChats()[0];
  if (chat) {
    cards.push({
      key: "chat",
      icon: "forum",
      kicker: "Private assistant",
      title: chat.title,
      detail: `${Math.ceil(chat.messages.length / 2)} ${chat.messages.length > 2 ? "questions" : "question"} · on this device`,
      to: `/offline/assistant?chat=${encodeURIComponent(chat.id)}`,
      cta: "Back to the chat",
    });
  }

  if (!cards.length) return null;
  return (
    <section className="welcome-back" aria-labelledby="wb-h">
      <h2 id="wb-h" className="title-m">
        Pick up where you left off
      </h2>
      <ul className="wb-list">
        {cards.map((c) => (
          <li key={c.key}>
            <Link to={c.to} className="wb-card card">
              <Icon name={c.icon} size={22} className="wb-icon" />
              <span className="wb-text">
                <span className="label-m wb-kicker">{c.kicker}</span>
                <span className="title-s wb-title">{c.title}</span>
                <span className="body-s muted">{c.detail}</span>
              </span>
              <span className="label-m wb-cta">
                {c.cta}
                <Icon name="arrow_forward" size={16} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
