# GEMINI.md

Antigravity-only notes. Read `AGENTS.md` first; these add to it.

## How this repo uses Antigravity

Claude (Claude Code) plans and reviews the work; Antigravity is called through the official CLI in headless
mode to write a scoped task (a pixel-art batch or a piece of code). Claude reviews the diff, runs the checks
and commits. Work like a worker with one brief: do that brief, nothing else, and report honestly.

- Seats (Google's Gemini 4 agents guide): Neon plans and judges, Hydrogen runs scoped steps, Carbon takes the
  one step that needs depth. Here: `gemini-4-neon-high` writes pixel art and copy; the Orchestrator
  (`gemini-pro-orchestrator-neon`: Neon plans, Hydrogen types) for multi-step code; `gemini-4-carbon-high`
  only for a long design or migration question, answered without editing files.
- Thinking HIGH is the default; xhigh only for the hardest multi-file debugging.
- Plan first for anything over one file: a numbered plan of 3–6 steps, each with the files it may touch and
  the check that proves it done. Then do the steps, one scoped step at a time.
- If a tool call fails twice, stop and report what failed instead of trying other ways around it.

## Sandbox limits on this machine (Windows)

- Commands run in the Antigravity terminal sandbox. Never run a command outside it and never set
  BypassSandbox: Google's safety monitor stops the run. If a command fails in the sandbox, say so and move on.
- The browser-based checks (`tools/check-pixel-*.js`, `tools/browser-regressions.js`) can't start Chromium in
  the sandbox. Don't run them: the harness runs them after you and sends you any failures.
- PowerShell blocks `npx.ps1` and `npm.ps1` here, so don't run npx, npm or prettier: the harness formats.
  Plain `node` works (for example `node --check <file>` or `node --test test/<file>.test.js`).

## Reply format

End every run with:

1. Files changed (one line each).
2. Commands run and their last lines of output.
3. What you could not verify, marked "not verified".
