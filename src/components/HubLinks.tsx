import { type HubPage } from "../data/mainHub";
import { Icon } from "./Icon";

/** "On the main Hub site": links from a page here to the matching pages on sites.usc.edu/ai-knowledge-hub. */
export function HubLinks({ pages, title = "On the main Hub site" }: { pages: readonly HubPage[]; title?: string }) {
  return (
    <aside className="hub-links" aria-label={title}>
      <span className="label-m hub-links-h">
        <Icon name="hub" size={16} />
        {title}
      </span>
      <ul>
        {pages.map((p) => (
          <li key={p.id}>
            <a href={p.url} target="_blank" rel="noopener">
              <span className="label-l">{p.label}</span>
              <span className="body-s muted">{p.blurb}</span>
              <Icon name="north_east" size={14} className="hub-links-go" />
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
