## (2026-12-07) — prism3-build-ui takes the build-screens test's follow-ups; prism3-rebind takes three plugin traps (#4635, #2874)

**What changed.** Shipped skill prose and the skills gate. No engine behavior and no emitted artifact changes.
- **`prism3-build-ui`, "Say what you can't build" (#4635 item 1).** Read strictly, the section forbade building any component in code, because none ships as code yet. A new paragraph says a component with a catalog entry is built in code as the stack's equivalent, restyled to its spec and recorded as a stand-in, and points to `prism3-build-screens` for the steps and the **Stand-ins** heading. A name in a `planned` list still gets no stand-in.
- **`prism3-build-ui`, rule 3 (#4635 item 2).** A pointer to the shadcn/ui and Tailwind themes: the three ways to export them, and `apps/studio/README.md` for the install steps, the stock class edits, dark mode beside the token CSS and the stock sizes.
- **`prism3-build-ui`, the rendered check (#4635 item 3).** Fixed widths (390px and 1280px), overlays open and closed, sideways scroll, and three passes a screenshot can't make: the keyboard path, reduced motion and hover. A pass the agent couldn't make goes under **Unsure**, like a view it couldn't render. UI built without `prism3-build-screens` now gets the same checks.
- **#4635 item 4** was already in: #4682 put the neutral-beside-destructive rule in `prism3-build-ui`, and #4687 tracks the def `avoid_when` text.
- **`prism3-rebind` §4 (#2874, part).** `fillStyleId` is read-only under dynamic-page like `textStyleId`, and `setFillStyleIdAsync('')` clears it. A cloned variant lands on the page, so append it to its set first, and wire Change to reactions last. The agent link stalls behind a backgrounded window, entries queued before switch-on come back `stale`, and the mailbox (`link`, `claimed`, `result:<id>`) is the first thing to read.

**Held by.** `lint-skills.ts` check 8 gains six owner rules with `#4635` ids, each held to its section; each rendered-check pass is its own bullet, so each fails by its own id. The `#4613` rule still holds the render paragraph, which now has to keep "then write the ledger" on one line. The rebind rows are plugin-API facts with no owner rule; check 5 caught a quoted `CHANGE_TO` (not declared in source) while drafting, so the row uses the UI's name instead.

**Trap.** Each `must` pattern matches inside one block, and a block is split at a blank line or a line opening with `- ` or `1. `. A phrase that wraps across a line break fails its pattern (`then write the ledger` did, twice, while drafting).

**Wording.** Shipped prose, so the exact text is in the PR body for the owner's approval.
