# Coforma Website Design Principles

Visual, interaction, and accessibility standards for the Coforma haunted-house archive (`house.css`, `index.html`, `scenes.js`, `art/`).

## Visual Language

- **Dark retro palette:** Grounded in CSS custom properties in `house.css` (`--void: #06070B`, `--panel: #171520`, `--slab: #1A1836`, `--white: #F0F6F2`), with distinct accent roles: `--green` (headings/status), `--cyan` (navigation and links), `--pink` (options/secondary actions), `--amber` (footer, plates, read marks), and `--violet` (structural borders).
- **Typography:** Monospace (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`) for headings, controls, status, and footer; system sans-serif for body copy at `line-height: 1.6`.
- **Colour is never the sole signal:** Interactive spots, read states, and options pair colour with borders, shapes, labels, icons, or text marks.

## Interaction & Motion

- **Single gate for motion:** All scene, rain, lightning, ghost, and neon animations live behind `[data-motion="on"]`. Respect reduced-motion preferences by keeping motion off when disabled.
- **Photosensitivity safety:** Flash effects (such as lightning strikes) stay well below `3 Hz` (currently one soft strike per 11-second cycle).
- **Ergonomics & hit targets:** Interactive buttons keep at least `44px x 44px` hit areas, a skip link, clear `:focus-visible` outlines (`3px solid var(--cyan)`), and responsive scaling so controls stay visible on short and mobile viewports.

## Accessibility Bar

- Maintain **WCAG 2.2 Level AA** contrast across all rooms, plates, dialogs, and controls, verified via `@axe-core/playwright` in `npm run test:e2e`.
- Ensure all rooms, hotspots, dialogs, and audio/band controls work with keyboard navigation and screen readers.

## Design Mockups & Prototyping (Google Stitch)

- **Tool:** **Google Stitch** via MCP for exploring layout refinements, new rooms, or visual tweaks before editing static assets.
- **Where it is connected:** Google AGY (CLI), Google Antigravity (Desktop), Claude Code (CLI), and Claude Desktop (**local sessions only**). It is not available in remote or cloud sessions.
- **Workflow:**
  1. Seed or update the Stitch project's design system from this file (`docs/DESIGN.md`) so generated mockups reflect the palette, typography, and WCAG 2.2 AA standards.
  2. Iterate on layout ideas in Stitch before modifying `index.html`, `house.css`, or `art/`.
  3. Treat Stitch output as **reference mockups**, not drop-in production code. Implement changes directly in the repo's plain static files with zero build step and zero runtime dependencies.
- **Artefact storage:** Keep raw exploratory screenshots and rejected mockups outside GitHub (in the vault's project `Artefacts/` folder).

## Testing Expectations for UI Changes

- Run `npm test` and standalone `npm run test:e2e` (Chromium, WebKit, and mobile iPhone 13 projects).
- Verify live rendering, keyboard navigation, and audio/motion controls in a real browser via **Claude in Chrome** before completing visual or interaction changes.
