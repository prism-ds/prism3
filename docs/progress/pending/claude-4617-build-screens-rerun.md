## (2026-12-15) — The build-screens test brief, rerun with the shipped skill (#4617, code half)

#4617's "Done when" asks for a rerun of its test brief with the new skill, needing no hand CSS beyond the stand-in restyling the ledger lists. The owner scoped it on 2026-12-15 as a one-off run with no harness. One fresh agent got only the brief and the shipped skills, plus the reference brand's committed exports and the two install READMEs the skill points to. It built the account settings page in React + shadcn/ui + Tailwind. Its ledger, report, screenshots and hand-written source are under `docs/superpowers/notes/4617-build-screens-rerun/`, with the audit in that folder's README.

**Result.** The skill closed the original test's gaps. Buttons measured 44px and the switch 64×32, and the switch-thumb clash is gone. The keyboard path, reduced motion and hover were checked in the render. One mode switch drives both `.dark` and `data-theme`, and the switch-versus-Save conflict was raised before the build. The criterion isn't met as written, though. About 70 lines of token-bound page-shell and heading CSS sit under Composed, not Stand-ins, and a stock Style Dictionary config stands in for `cli.ts --css`, which needs a brief the reference brand doesn't have (#4636). Whether page-shell CSS counts is held for the owner on the PR.

**Found.** The skill's 11px caption is the house brand's: the reference brand's `type.caption.md.default` is 10px. Proposed wording is held for owner approval, and the shipped skill is unedited. The Studio README's 24px switch thumb is wrong for every brand (28px), filed as #5421.

**Not done here.** The Figma-side test runs as a Mac job. Its checklist is drafted on the PR, and #4617 closes when that job reports back.
