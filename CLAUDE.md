# Coforma Website Instructions

Archive website of Coforma (2011 to 2021), built as an interactive haunted house with plain static files and no build step. Inherits global rules from `~/.claude/CLAUDE.md`.

## Commands
- Unit tests: `npm test` (`node --test "tests/*.test.js"`)
- E2E & accessibility tests: `npm run test:e2e` (Playwright + `@axe-core/playwright`; run standalone, never chained with `&&`, so `sandbox.excludedCommands` allows Chromium to launch on macOS)
- Local preview: `python3 -m http.server 8080`
- CI workflow: `.github/workflows/checks.yml` (runs `npm ci`, `npm test`, Playwright chromium + webkit, `npm run test:e2e`)

## Conventions & Gotchas
- **Plain static files, zero build step:** HTML, CSS, vanilla ES modules (`house-logic.js`, `house.js`, `scenes.js`, `band.js`), SVG art under `art/`, audio under `audio/`.
- **Australian English**, zero em-dashes in new docs and PR copy.
- **Motion & accessibility:** Nothing animates unless `body[data-motion="on"]`. Keep flash rates well below `3 Hz` (see `house.css`), maintain `>= 44px` minimum hit targets, keep `:focus-visible` outlines clear, and never encode meaning by colour alone.
- **Machine-readable archive files:** `coforma.md`, `llms.txt`, `robots.txt`, and `sitemap.xml` are tested by `tests/ai-files.test.js`; keep them accurate and consistent.
- **Deployment rules:** `CNAME` and deploy workflow invariants are covered by `tests/deploy.test.js`.
- **UI mockups:** Use **Google Stitch** via MCP (local sessions only: AGY CLI, Antigravity Desktop, Claude Code CLI, Claude Desktop) per `docs/DESIGN.md`. Treat generated HTML/screens as references, not drop-in production code.
- **Product & design docs:** See `docs/PRODUCT.md` and `docs/DESIGN.md` rather than duplicating principles here.

## Boundaries
- Commit on `dev`; open PRs into `main`. Never push directly to `main`.
- Never commit secrets, `.env`, `.playwright-browsers/`, `test-results/`, or `.claude/.cc-writes/`.
