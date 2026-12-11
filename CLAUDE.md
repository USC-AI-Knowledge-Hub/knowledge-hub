# USC AI Knowledge Hub

Vite + React 19 + TypeScript single-page app, deployed to GitHub Pages.
A daily GitHub Action refreshes the YouTube video library.

## Commands

- `npm run dev`: local dev server
- `npm run build`: typecheck and production build (`dist/`)
- `npm test`: Vitest (pipeline unit tests plus an offline end-to-end run)
- `npm run videos`: run the video pipeline (see the video-curation skill)
- `npm run discover`: find new tools from the trusted feeds and file them in the category tree (`-- --dry-run` to preview)
- `npm run vet-feeds`: test every candidate and current tool-discovery feed (reachable, recent, on topic, finds names) and write `scripts/discovery/feed-report.md`; also runs as the "Vet feeds" workflow
- `npm run courses`: check every course, editors' pick and talk against YouTube (`--check --strict` in CI)
- `npm run theme`: regenerate `src/styles/tokens.css` from the brand colors
- `npm run brand-images`: redraw `public/og.png` (the share preview) and `public/favicon.png`

## Layout

- `src/data/`: all content. `tools.ts` (tool reviews and pipeline match rules),
  `roadmap.ts` (the AI course and certification roadmap: 43 items by level, from the program's roadmap spreadsheet),
  `placement.ts` (Find your level), `careers.ts` (Stay relevant habits),
  `learn.ts` (modules and learning paths), `courses.ts` (full video courses mapped to modules),
  `talks.ts` (talks, debates, keynotes and podcasts), `guided/` (guided lessons and course paths),
  `landing.ts` (the home page: why a credential matters, starting points, featured courses, starter tools),
  `topics.ts`, `types.ts`.
- `src/pages/`, `src/components/`, `src/lib/`: the app.
- Learn section: `/learn` is Courses and certifications (`src/pages/Roadmap.tsx`, cards in `src/components/RoadmapCard.tsx`;
  a visitor's plan, level and field are kept in the browser by `src/lib/roadmapPlan.ts`, which picks up the older bucket
  progress). `/start` is Find your level, `/learn/careers` Stay relevant, `/learn/lessons` the AI at work lessons and paths.
  A roadmap item's id is stored with board posts and plans, so never change one; update `ROADMAP_CHECKED` when prices are
  re-checked. Full video courses live at `/watch/courses`.
- Home (`src/pages/Home.tsx`): returning visitors get "Pick up where you left off" (`src/components/WelcomeBack.tsx`):
  their course plan, a started learning path and their latest assistant chat, all read from the browser.
- `src/data/sections.ts`: the site's structure. The header links (bottom bar on phones), the tabs at the top of a section's pages and the footer are
  built from it. A new page goes in a section (`sections.test.ts` fails if a page belongs to none).
- `src/styles/`: `tokens.css` (generated), `base.css` (system and components), `pages.css`.
  Pages load on demand (`src/main.tsx`), and a page's own stylesheet (`prompts.css`, `compare.css`…) loads with it,
  so a class used by more than one page belongs in `base.css` or `pages.css`.
- `src/lib/seo.ts`: every page's title, description, canonical address, text and structured data,
  built from the data files. `npm run build` ends with `scripts/prerender.ts`, which writes a real
  HTML page per route plus `sitemap.xml` and `robots.txt`. A new page type needs an entry in
  `pageMeta` and `allPaths`; `src/lib/__tests__/seo.test.ts` fails if a title or description is
  missing, too long or repeated.
- Offline AI section: the private assistant (`/offline/assistant`), `/offline` and `/green` (Use AI lightly).
- Offline mode: `/offline` (`src/pages/Offline.tsx`, `src/lib/offline.ts`) lets a visitor save the app
  to their browser. It is opt-in: `scripts/offline/sw.template.js` becomes `dist/sw.js` at build time
  (`scripts/service-worker.ts`) and only registers after "Save for offline use". Model files are
  kept by the model libraries in Cache Storage, not by the worker. Change the worker's code and the
  `e2e/offline.spec.ts` tests (they really go offline) must still pass.
- Models: `src/lib/tutor/registry.ts`. `tutor: true` models appear in the lesson tutor's picker (keep
  them compact); every model appears in the private assistant (`/offline/assistant`), a general-purpose
  chat that isn't grounded in lessons, with everyday work tasks (`src/lib/assistantTasks.ts`: a short form becomes a brief
  for the model, within its 4,096-token window) and a standing brief saved in the browser. It's a chat app: several chats
  in a sidebar, plus a name, a theme (Doheny, Cardinal and gold, Typewriter, Leavey late night) and live or all-at-once answers,
  all kept in the browser by `src/lib/assistant.ts`. Chats can be pinned, downloaded as Markdown and given one attached
  text file (read in the browser, cut to 2,400 characters); Ctrl/⌘+Shift+O starts a chat and `?chat=<id>` opens one. The thread scrolls in its own pane and follows new text only while
  the reader is at the bottom. A WebLLM model needs `vramMb` and an id that exists in the installed
  WebLLM's list: `models.test.ts` checks both, and `npm run model-sizes` (browser CI) checks download sizes.
  `src/lib/tutor/fit.ts` guesses whether a model suits the device from its reported memory ("Best fit", warnings, "try a smaller model").
  The "Check model sizes" workflow measures candidate models on Hugging Face and saves `scripts/model-sizes-report.json`; add a model only with a measured size.
- AI Team (`/team`, `src/pages/Team.tsx`, `src/components/board/`, `src/lib/board/`, `src/data/team.ts`): a discussion board for each roadmap course, grouped by level
  (plus the two earlier bucket courses not on the roadmap, in `buckets.ts`, so their posts stay reachable) and a general tools board,
  no accounts. Posts live in Google Cloud Firestore with an anonymous Firebase sign-in per browser (`src/lib/board/firebaseStore.ts`,
  loaded only on these pages; set up per `firebase/README.md`; the site reads the `FIREBASE_API_KEY` and `FIREBASE_PROJECT_ID`
  repository variables at build). `firebase/firestore.rules` is the only guard and is generated by `scripts/gen-firebase-rules.ts`
  (`npm run firebase-rules`; a test fails if it's stale). `npm run test:firebase` runs `firebase/__tests__/` against Google's emulators
  (needs Java), also in CI. The older Supabase store (`supabase/`, `BOARD_URL`) is used only when Firebase isn't set; with neither,
  the board keeps posts on the visitor's device.
  The board list is compact rows with course badges (`src/components/CourseBadges.tsx`) and filters for level, time, price, type,
  field and job postings (`src/data/courseFacets.ts`, shared with the time and price filters on `/learn`; a time not stated in
  hours counts as "Varies"). A board shows the course's facts beside the conversation, and topics earn badges from the
  conversation itself (Most helpful, New, Needs an answer / N answers: `postBadges` in `Board.tsx`), so nothing new is stored.
- Video picks (`/team/picks`, `src/pages/TeamTest.tsx`, `src/lib/board/recs.ts`): students recommend a YouTube video with a one-line
  headline and their name, and vote (👍, one per browser) on each other's picks. Picks are posts on the board database
  (board `video-recs`, topic `hub` or `found`), so they need no extra tables; the picture is the video's own thumbnail.
- Watch (`/watch`, `src/pages/Watch.tsx`): the library as a map of tasks (`src/components/TaskExplorer.tsx`, `src/lib/watchMap.ts`).
  Each video is filed under one task by what its title says it does ("make AI videos with ChatGPT" is Create video), else
  by a specialist tool's task, else (no tool) its topic, else "General AI" (general assistants with no task in the title).
  A tool gets a bubble in every task it has videos in; picking or searching a task zooms in to its tools. Phones get tiles instead of the map. `e2e/watch.spec.ts` covers it.
- Content date floor: `src/data/since.ts` (`CONTENT_SINCE`, 2026-01-01). The pipeline drops anything older, and editor-picked
  lesson videos, talks and courses published before it are hidden (a course counts by its newest lesson, recorded by
  the daily course check).
- Talks tab: editors' picks in `src/data/talks.ts`, plus talks and podcasts the daily run finds on `TALK_CHANNELS`
  (`scripts/pipeline/config.ts`), saved as `talks` in `videos.json` and labelled "Picked automatically".
- `scripts/pipeline/`: the daily video pipeline.
- `scripts/discovery/`: the daily tool discovery run (`npm run discover`). It writes `public/data/discovered.json`
  and `taxonomy.json`; `src/data/catalog.ts` and `src/lib/catalogStore.ts` combine them with `tools.ts` for the site
  and the pipeline. Discovered tools are always labelled "Not reviewed yet".
- `public/data/videos.json`: pipeline output, committed by the Action.
- `public/data/courses.json`: live course check (lesson counts, hours, availability).

## Skills

- `m3-expressive`: design system rules (Material 3 roles in an editorial style: serif headlines, warm paper). Load before any UI change.
- `frontend-design` (Anthropic): general visual design guidance.
- `video-curation`: the pipeline. Load before changing it or the tool catalog.

## Content rules

- Every tool profile uses the same fields. Update `lastReviewed`/`nextReview` when re-tested.
- Tool logos are 8-bit pixel renditions (`src/data/pixelLogos.ts`), shown only to identify a tool
  next to its name. Official shapes come from Simple Icons (CC0); no other logo sources. Remove a
  logo if its owner asks.
- Only claim USC access (`usc: "provided"`) when it's confirmed. Otherwise use `"check"`.
- Curated videos in `learn.ts` and courses in `courses.ts` must be ones an editor has watched.
- Courses must be real courses (a planned sequence, or one long structured video) from the
  original publisher's channel. `channel` must match YouTube exactly; CI fails otherwise.
- Copy is sentence case, plain and specific. No hype.
