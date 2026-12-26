## (2026-12-26) — A release PR's checks are run before the release PR (#6617, #6609)

**What changed.** The first fold PR the bot opened (0.241.0) failed four checks. All four causes are fixed, and `lint-folded-tree.ts` folds what is pending in a scratch clone and runs the suites that read a folded tree there, in the `studio` job, in about half a minute.

**Why / what a diff cannot show.** Nothing on `main` was wrong as `main` stood: each failure needed a folded tree, and nothing had built one. The four causes, three of them in the checks:

- **The star.** The page drew `CIE L*` correctly. `test-docs-route.ts` took any `*` for markdown. It now looks for a mark's opening star, which a leftover pair always has. #6609 was the same confusion on the drawing side: `control.size.*, … icon.size.*` was read as a pair and set in italics. The component suite compared letters and digits only, so it couldn't see that.
- **The class.** All 272 changes were under the right class. Sets that share a reader summary share a line (`a, b: sentence`), and the suite looked for each set's name right beside the sentence. 0.241.0 is the first version with a shared line.
- **The replay.** One `lint-push-base.ts` case deletes a pending note before it adds it again. After a fold the note is gone, so that commit was empty. The note is now taken out in a step of its own, only where it is held. An empty `parent` still says CANNOT RUN: don't reach for `--allow-empty`, which would hide an edit that did nothing.
- **The entry.** `lint-progress-order.ts` exempts a pure fold from carrying an entry, and its list of what a fold writes didn't hold the two contract baselines. This is the first fold to move their numbers (#5976). A baseline counts only when the number, and the pending `since`s it fills, are its whole diff. CI stopped before this one; the review of #6617 found it.

**Not in here.** The page also calls a renamed set removed and leaves some breaking changes out of Breaking (#6620). No check fails on that, and the wording is the owner's.

**The trap.** `lint-push-base.ts` in full takes over a minute on a folded tree, so the new check runs it with `--build-only`: every replay is built and no gate is run. The fold PR's own CI still runs the whole of it.
