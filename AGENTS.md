# AGENTS.md

Shared rules for every coding agent working in this repo (Codex, Antigravity/Gemini, others).

## Project

"Cuaderno de aventura": a D&D 5e **2014** campaign app (character sheets, a DM screen, a shared battle board
with pixel-art minis, terrain, props and spell animations). Plain browser JavaScript, no build step, served as
static files (GitHub Pages) with a service worker; Supabase for the shared table. All UI text is **Spanish
(Argentina)**: voseo ("tocá", "elegí"), same tone as the existing screens.

## Where things live

- `app.html` (sheet), `dm.html` (DM screen), `board.html` (board on its own), `index.html` (landing).
- Board: `board.js`, `board-core.js` (logic without a browser), `board-gen.js` (map generator),
  `board-art.js` (pixel terrain painter), `board-props.js` + `board-pixel-props-*.js` (furniture),
  `board-pixel-fx.js` (spell animation engine), `fx/spells/board-pixel-spells-*.js` (spell animations).
- Minis: `miniatures.js`, `miniature-mesh.js`, `miniature-wardrobe.js`, `miniature-ancestries.js`.
- Pixel art contracts: `docs/pixel-spells/BRIEF.md`, `docs/pixel-props/BRIEF.md`. Follow them exactly.
- Tests: `test/*.test.js` (node), `tools/browser-regressions.js` (Playwright), `tools/check-pixel-*.js`.

## Commands

- Format: `npx prettier --write <changed files>` (JS, HTML, CSS, MD).
- Service worker: `node tools/stamp-sw.js` after changing any app file (`test/sw.test.js` checks the stamp).
- Tests: `npm run check` (prettier check + node tests). Browser: `node tools/browser-regressions.js`.
- Pixel art checkers: `node tools/check-pixel-spells.js <file>`, `node tools/check-pixel-props.js <file>`.

## Done means

- The task's own tests exist and pass; `npm run check` and `node tools/browser-regressions.js` pass.
- Prettier run on changed files and the service worker restamped.
- The final reply lists files changed, commands run with their result, and anything not verified, marked
  "not verified". Never claim a check passed that you did not run.

## Never

- Commit, push, merge or run any git command that changes history: a human reviews and commits.
- Touch secrets, `.env*`, Supabase keys or `supabase/migrations` unless the task says so.
- Change app behaviour to make a test or a recording pass; report the bug instead.
- Edit files outside the task's scope, or rewrite passing code you were not asked to change.
- Invent numbers or results: if you did not measure it, say "not measured".
