# Coforma Website Product Principles

Coforma (2011 to 2021) no longer trades; this site is its permanent factual archive presented as an interactive haunted house.

## Core Audience & Purpose

- **Primary users:** Former clients, colleagues, curious visitors, and automated readers (`llms.txt`, `coforma.md`) looking for accurate facts about Coforma's history and work.
- **Core promise:** Factual, durable archive content delivered with playful craft, fast loading, and zero maintenance overhead.

## Product Invariants

1. **Zero build step:** Ship plain static HTML, CSS, vanilla JS, SVG, and audio so the site remains easy to host and archive indefinitely.
2. **Factual archive accuracy:** Keep `coforma.md`, `llms.txt`, and room text consistent and factually grounded in Coforma's real history (2011 to 2021).
3. **Interactive without trapping:** Every room, interaction, and reward must be reachable by mouse, touch, and keyboard, with a jump menu (`#jump`) and readable text mode.
4. **Motion is opt-in / controlled:** Weather and scene animations only run when `data-motion="on"`.
5. **Automated verification:** Keep unit tests (`tests/*.test.js`), deployment invariants (`tests/deploy.test.js`), and cross-browser Playwright + axe checks green.

## Non-Goals

- Adding frameworks, bundlers, analytics trackers, or backend services.
- Turning the archive into an active consultancy marketing site.
- Visual effects that compromise readability, keyboard access, or photosensitivity safety.

## Decision Rubric

When trade-offs arise, prioritise in this order:

1. **Archive durability & factual accuracy** over novelty.
2. **Accessibility & keyboard/mobile usability** over visual gimmicks.
3. **Playful atmosphere & craft** over generic static templates.
4. **Simplicity (zero dependencies at runtime)** over tooling convenience.
