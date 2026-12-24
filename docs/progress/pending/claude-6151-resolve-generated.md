## (2026-12-23) — A script settles merge conflicts in generated files (#6151)

**What changed.** After `git merge origin/main` stops, `node tools/resolve-generated/resolve.mjs` settles a conflict in a generated file by generating it again: `out/`, the reports, the other files `regen.ts` writes whole, `commands.json` and `component-surface.json`. It stages the result and prints a list for the PR body. A conflict in any other file stops it, by name, before it changes anything. `CONTRIBUTING.md` §2 says when to run it.

**Checked on four real merges** from 2026-12-20 to 12-23, replayed: two in the token usage report, two in `component-surface.json` (one merge had both) and one in `out/`. Drift, component surface and the agent reference passed after each. Three trees came out byte-identical to the merge that landed; the fourth landed with hand edits to source in the same commit.

**It always runs `regen.ts`, not only for the file in conflict.** In the `out/` replay one file was in conflict and eight more had merged clean and wrong (#4459). The surface baseline is the exception: it is accepted only when it is in conflict, so a surface that moved without one still reaches a person.

**Trap: `regen.ts` writes into a guide a person writes.** `emit-guide-counts.ts` sets the component-set count in `build-components.md`. The script puts that file back and exits 1, because it must not touch hand-written files. Two PRs that each add a component will meet this.

**Trap: git forgets a conflict once the file is added.** A file staged with its markers still in it looked settled, and the script passed over it. It now searches what is staged for any of the three marker lines, since a lone `=======` is what a half-finished edit leaves, and stops by name. Found in review.

**This saves the hand work, not the CI round.** The merge still needs its run.
