import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { SECTIONS, hrefOf, sectionOf, tabsFor } from "../data/sections";
import { useSeo } from "../lib/useSeo";
import { useThemeMode } from "../lib/theme";
import { HUB_FOOTER } from "../data/mainHub";
import { Icon } from "./Icon";
import { PlayerProvider } from "./Player";
import { Tutor } from "./tutor/Tutor";

/** The wordmark: USC in the serif face, then the Hub's name. */
function Wordmark({ tagline = true }: { tagline?: boolean }) {
  return (
    <Link to="/" className="wordmark" aria-label="USC AI Knowledge Hub home">
      <span className="wm-usc" aria-hidden="true">
        USC
      </span>
      <span className="wm-text" aria-hidden="true">
        <span className="wm-name">AI Knowledge Hub</span>
        {tagline && <span className="wm-tag">Learn. Experiment. Discover.</span>}
      </span>
    </Link>
  );
}

/** The main sections as text links in the header (desktop). The logo is the way home. */
function TopNav() {
  const { pathname } = useLocation();
  const here = sectionOf(pathname);
  return (
    <nav className="topnav" aria-label="Primary">
      {SECTIONS.filter((n) => n.to !== "/").map((n) => (
        <Link key={n.to} to={n.to} className="topnav-link" aria-current={here === n ? "page" : undefined}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

/** The main sections in the bottom bar (phones). A section stays lit on all its pages: "Find your level" lights Learn, "Use AI lightly" Offline AI. */
function NavItems() {
  const { pathname } = useLocation();
  const here = sectionOf(pathname);
  return (
    <>
      {SECTIONS.map((n) => (
        <Link key={n.to} to={n.to} className="nav-item" aria-current={here === n ? "page" : undefined}>
          <span className="pill">
            <Icon name={n.icon} />
          </span>
          {n.label}
        </Link>
      ))}
    </>
  );
}

/** Tabs for the pages inside the current section, on each of those pages. */
function SectionNav() {
  const { pathname, search } = useLocation();
  const tabs = tabsFor(pathname, search);
  const list = useRef<HTMLUListElement>(null);
  // On a phone the row scrolls sideways: bring the current tab into view.
  useEffect(() => {
    const ul = list.current;
    const on = ul?.querySelector<HTMLElement>('[aria-current="page"]');
    if (ul && on) ul.scrollLeft = on.offsetLeft - (ul.clientWidth - on.offsetWidth) / 2;
  }, [pathname, search]);
  if (!tabs) return null;
  return (
    <nav className="section-tabs" aria-label={`${tabs.section.label} pages`}>
      <ul ref={list}>
        {tabs.section.pages.map((pg) => (
          <li key={hrefOf(pg)}>
            <Link to={hrefOf(pg)} className="section-tab state" aria-current={pg === tabs.current ? "page" : undefined}>
              {pg.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SearchBox() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const [q, setQ] = useState(pathname === "/search" ? params.get("q") ?? "" : "");

  useEffect(() => {
    if (pathname !== "/search") setQ("");
  }, [pathname]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <form role="search" className="search" onSubmit={submit}>
      <Icon name="search" />
      <label htmlFor="global-search" className="visually-hidden">
        Search tools, lessons and videos
      </label>
      <input id="global-search" type="search" placeholder="Search tools, lessons and videos" value={q} onChange={(e) => setQ(e.target.value)} />
    </form>
  );
}

export function Layout() {
  const { isDark, toggle } = useThemeMode();
  const { pathname } = useLocation();
  useSeo();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <PlayerProvider>
    <div className="shell">
      <a href="#main" className="skip">
        Skip to content
      </a>
      <div className="utility">
        <div className="utility-in">
          <span>University of Southern California</span>
          <span className="utility-note">A student-powered initiative · Built for the USC community</span>
        </div>
      </div>

      <header className="topbar">
        <div className="topbar-in">
          <Wordmark />
          <TopNav />
          <span className="spacer" />
          <SearchBox />
          <Link to="/search" className="icon-btn state search-btn" aria-label="Search">
            <Icon name="search" />
          </Link>
          <button type="button" className="icon-btn state" onClick={toggle} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}>
            <Icon name={isDark ? "light_mode" : "dark_mode"} />
          </button>
        </div>
      </header>

      <main id="main" className="main">
        <SectionNav />
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-in">
          <div className="footer-brand">
            <Wordmark tagline={false} />
            <p className="body-m muted">Curiosity, shared. A practical guide to AI for the USC community, built and reviewed by USC AI Knowledge Hub Fellows.</p>
          </div>
          <div className="footer-groups">
            {SECTIONS.filter((sec) => sec.pages.length).map((sec) => (
              <nav key={sec.to} className="footer-links body-s" aria-label={sec.label}>
                <p className="label-l">{sec.label}</p>
                {sec.pages.map((pg) => (
                  <Link key={hrefOf(pg)} to={hrefOf(pg)}>
                    {pg.label}
                  </Link>
                ))}
              </nav>
            ))}
            <nav className="footer-links body-s" aria-label="Main Hub site">
              <p className="label-l">Main Hub site</p>
              {HUB_FOOTER.map((p) => (
                <a key={p.id} href={p.url} target="_blank" rel="noopener">
                  {p.id === "home" ? "Hub home" : p.label}
                </a>
              ))}
            </nav>
            <nav className="footer-links body-s" aria-label="More">
              <p className="label-l">More</p>
              <a href="/feed.xml">RSS feed</a>
            </nav>
          </div>
        </div>
        <div className="footer-base body-s muted">
          <span>© {new Date().getFullYear()} USC AI Knowledge Hub</span>
          <span>Use AI responsibly. Follow your course policies. Verify what matters.</span>
        </div>
      </footer>

      <nav className="bottom-nav" aria-label="Primary">
        <NavItems />
      </nav>
      <Tutor />
    </div>
    </PlayerProvider>
  );
}
