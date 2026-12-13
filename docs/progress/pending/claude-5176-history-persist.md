## (2026-12-13) — History says it covers this session only (#5176, part)

**What changed.** The owner found that History lost a finished Update file run when the plugin was closed and reopened. That is by design since #4992 S4:
- History's rows are one node per session (`apps/studio/src/shell/activity.ts`).
- The main thread's copy of them, `apps/plugin/src/activity-log.ts`, says it "persists nothing".

So persistence isn't built. Whether runs should be kept, for how long, and per user or per file is the owner's design call, asked on the PR. Instead, the History tab now ends with a line saying it keeps this session's runs only (DRAFT, #5176), and test-chrome's 4992-S4 Figma cases assert the line's exact words, both before and after a run.

**Decisions inside the lane.**
- The line is always shown, not only when History is empty. A run already in the list is just as gone after a reopen.
- It names "the plugin", because History mounts only in the Figma host (`main.ts`).
