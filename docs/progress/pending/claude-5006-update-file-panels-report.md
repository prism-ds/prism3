## (2026-12-18) — `update-file` reports the Usage panels group when the panels wait on the template (#5006)

**What was wrong.** With usage panels added, a file with no `_Doc-block` that lacks some of the sets it is made from, and a Usage panels group to draw, the panel's Update file builds the template's sets first (`panelsFirstOf`, #4809), then updates. The agent's `update-file` (#4994 PR A) runs only the Update step. So it ran the update over the panels group with no template to draw from, and the two paths disagreed in that one case.

**Owner decision (2026-12-17): report it.** `update-file` does not build the template. It leaves the Usage panels group out of its update, as if that group's tick were off, and still lists the group under `groups.panels`. Its check data carries `panelsLeftOut` { sets, lacks, run: `build-components` }. Its verdict ends with one DRAFT line, held for the owner on the PR, that names the sets, the missing `_Doc-block`, what `build-components` builds, and `update-file` again. The line sits ahead of the build clause (#2177), in the summary an agent reads and in the Activity lines.

**One rule, two callers.** The condition moved into `update-scope.ts` as `panelsWaitOf`, which the main thread can import. `panelsFirstOf` now reads it, so the panel and the command cannot disagree on when the panels wait.

**Tests.** `test-update-file-command.ts` gains three arms in the file its kept-edits arms already used, which has panels added and no `_Doc-block`:
- `#5006 wait/panel`: the panel's rules would build Tag first for focus-ring and skeleton.
- `#5006 wait/check`: the command leaves those same sets out and names them.
- `#5006 wait/confirm`: the confirm writes nothing and says the line.

Those kept-edits arms had been passing only because of the divergence this fixes. They now run after a stand-in `_Doc-block` is added, so they still cover "the panels group runs once the template is in". The alias arms run with the stand-in removed again and spinner's held change recorded again, so both of their runs update spinner. Before, they relied on the panels group running.
