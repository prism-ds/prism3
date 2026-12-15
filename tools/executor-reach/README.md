# `tools/executor-reach/`

Moved from `tools/CLAUDE.md` (#5397), which now only indexes the tools.

`history.ts` measures which component sets each past `EXECUTOR_REVISION` redrew (#3101): per revision commit, the
parent's executor against the commit's, over the commit's own plans and shim, through today's
`apps/plugin/reach-draw.ts`. It is the measurement `apps/plugin/src/executor-reach.json`'s entries from the floor up
were written from. **Its gate sibling is `apps/plugin/lint-executor-reach.ts`**, which runs the same `reach-draw.ts`
for the one revision a PR raises and fails an entry that names fewer sets than moved; the tool answers for the
revisions before the gate existed and exits 0. Minutes per revision; `--jobs` runs revisions side by side.
