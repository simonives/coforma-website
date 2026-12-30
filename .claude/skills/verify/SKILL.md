---
name: verify
description: "Verify changes to coforma-website with unit tests, Playwright cross-browser/axe E2E tests, and live browser checks. Skip for docs-only edits."
user-invocable: true
---

Verify changes end to end before reporting completion. Automated checks run every time for code/asset changes; interactive checks run when UI, audio, or layout changed.

## Automated checks (always run)

1. **Unit & invariant tests:** Run from the repo root:
   - `npm test` (runs `node --test "tests/*.test.js"`, including `ai-files.test.js`, `deploy.test.js`, `house-logic.test.js`, `page.test.js`, `scenes.test.js`).
2. **E2E & accessibility tests:** Run `npm run test:e2e` as a **standalone command** (never chained with `&&`, so global `sandbox.excludedCommands` allows Chromium to launch on macOS). This starts a local HTTP server on `127.0.0.1:8787` and executes Playwright + `@axe-core/playwright` across Chromium, WebKit, and mobile viewports.

## Interactive checks (when UI/CLI changed or requested)

3. **Live browser verification:** Serve the site with `python3 -m http.server 8080` if not already running. Open it with **Claude in Chrome**, navigate through rooms, toggle motion and band/audio controls, open dialogs, and confirm:
   - Zero new console errors or broken asset requests.
   - Keyboard navigation, skip link, `:focus-visible` outlines, and `#jump` menu work cleanly.
   - Motion obeys `[data-motion="on"]` and no visual flash approaches `3 Hz`.
4. **Try to break it:** Test narrow mobile viewport, short viewport height (ensure controls remain visible), rapid clicking on hotspots/band button, and direct navigation to `contact.html` and `404.html`.

## Reporting

5. **Report accurately:** State exactly which commands and browser checks ran, what passed or failed (with exact error text if any), and note any skipped interactive checks in one line.
