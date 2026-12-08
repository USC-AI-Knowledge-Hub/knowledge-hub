---
name: m3-expressive
description: The Hub's design system — Material 3 roles and components in an editorial style (serif headlines, warm paper, hairlines). Color roles, type, shape, motion and component rules. Load before adding or restyling any page or component in src/.
---

# The Knowledge Hub design system

The site hand-rolls Material 3 color roles and components instead of using a
component library, so every component shares one token set and stays small.
Since December 2026 it is set in an editorial style, after the Hub's own concept
site: Libre Caslon Display headlines, DM Sans text, warm cream paper, white
cards with hairline borders, small radii and cardinal accents. Read this before
touching `src/styles/` or adding UI.

## Color

- Roles are generated, never hand-written: `npm run theme` runs
  `scripts/gen-theme.ts` and rewrites `src/styles/tokens.css`.
- The seed is USC Cardinal `#990000` with the Fidelity scheme and the 2025
  spec. Three overrides: secondary is a quiet warm beige (selection
  states), tertiary is USC Gold, and neutrals use a warm paper hue (`PAPER_HUE`) at low
  chroma so surfaces read as cream stock, not pink.
- Use `--md-sys-color-*` roles and the few `--kh-*` aliases in `base.css`:
  `--kh-sheet` (card white), `--kh-line` (hairline), `--kh-accent` (cardinal as
  text or icon color; it lightens in dark mode). `primary-container` is true
  cardinal and is the fill for primary actions; text on it is white. Never set
  text in `primary-container` directly: use `--kh-accent`.
- The home page's pastel icon tiles (`.tone-sage`, `-clay`, `-lavender`,
  `-sand`, `-teal`) are fixed colors with dark ink in both themes.
- Difficulty has its own harmonized palette: `--kh-beginner`, `--kh-intermediate`,
  `--kh-advanced`, each with `-container` and `on-` variants. Use it only to mean
  difficulty.
- Light, dark and high-contrast are all generated. Check every change in both
  themes (the moon/sun button in the top bar).

## Difficulty is always shown the same way

Signal bars (`<Bars>`) plus the level color, via `<Level level=… />`. Never
invent another difficulty indicator.

## Type

Two families. `.display-l` … `.headline-s` and `.title-l` are Libre Caslon
Display at weight 400 (it has no bold; never fake one); `.title-m` and below,
body and controls are DM Sans. The wordmark's "USC" is Libre Caslon Text 700.
Sentence case everywhere. The one exception is `.kicker`: a short cardinal
label in tracked capitals above a headline, used sparingly (a section, a
feature, a banner), never on every heading. The utility band at the top is the
other place capitals appear.

## Shape

- Scale tokens: `--md-shape-xs` (2px) … `--md-shape-2xl` (10px), nearly
  square. `--md-shape-full` is for badges, level pills, switches, avatars and
  progress only, never buttons or cards.
- Buttons are 4px rectangles: `filled` cardinal, `outlined` and `tonal` white
  with a hairline. Cards are white sheets with a 1px `--kh-line` border that
  darkens (plus a soft shadow) on hover. No shape morphs.
- Course covers and the tutor use the shape library in `src/lib/shapes.ts`
  (cookies, clover, sunny).
- Tools are identified by their logos as 8-bit pixel art (`ToolMark` /
  `PixelMark`, data in `src/data/pixelLogos.ts`), always next to the tool's
  name and only to identify it. Each is a 16×16 grid on the same light retro
  tile (stepped corners, 1px ink outline, hard pixel shadow) in both themes.
  Shapes come from Simple Icons (CC0, rasterized by
  `scripts/gen-pixel-logos.ts`, touched up by hand) or are hand-drawn homages;
  where we don't know a logo we draw an icon of what the tool does. No other
  logo sources. Render at 16, 24, 32, 48 or multiples of 16 so pixels stay square.
- "Pixelify Sans" is an accent face for the tool pop-up's character card only
  (`.px-font`), never body text, never below 12px.

## Motion

- `--md-spring-fast` / `--md-spring` for spatial changes, `--md-effect*` for
  color and opacity. All collapse to ~0 under `prefers-reduced-motion`.
- Keep motion quiet: hover states, the tool map, the tutor. Don't add
  fade-in-on-scroll to sections.

## Layout

- A dark university band, then a sticky white header (wordmark, the sections
  as text links, search, theme) at ≥ 840px; below that, the header keeps the
  wordmark and the bottom navigation bar carries the sections.
- Content max width 1240px; 16px gutters on mobile, 32px on desktop.
- Every page must work at 360px wide with no horizontal page scroll.

## Components (src/components)

`Icon` (Material Symbols Rounded), `Level`/`Bars`, `ToolMark`, `Segmented`
(connected button group, radio semantics), `WavyProgress`, `VideoCard`/`VideoRow`,
`Player` (dialog with youtube-nocookie embed), `Layout`.
Reuse these before writing new ones.

## Accessibility floor

Visible focus rings (`:focus-visible` gold outline), labels on every input,
`aria-pressed` on toggle chips, `role="radiogroup"` on segmented buttons,
skip link, alt text or `aria-hidden` on every image or decorative SVG.

## Check your work

`npm run build`, then screenshot the changed pages at 1440px and 400px in
light and dark. The broader design principles are in the `frontend-design` skill.
