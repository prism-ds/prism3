# tools/resolve-generated/

Settles merge conflicts in generated files (#6151). A conflict in one has a single right answer, what its generator
writes from the merged sources, so nobody should settle it by hand.

```bash
git merge origin/main                          # stops on a conflict
node tools/resolve-generated/resolve.mjs       # about 45 seconds
git diff --cached                              # read it, then commit the merge
```

It takes either side of each conflicted file, only so the file parses, then runs `regen.ts` and
`emit-agent-reference.ts`, and `lint-component-surface.ts --accept` when that baseline is in conflict. It stages what
they wrote and prints the list for the PR body. It never commits.

| It settles | Generator |
|---|---|
| `packages/engine/out/**` and every other file `regen.ts` writes whole, the reports under `docs/public/reports/` included | `regen.ts` |
| `docs/public/reference/commands.json` | `emit-agent-reference.ts` |
| `packages/engine/schema/component-surface.json` | `lint-component-surface.ts --accept`, which still refuses without a change note |

## What it won't do

- **Touch a file a person writes.** One in conflict stops it before it changes anything, and it names the file. Settle
  that file, `git add` it, and run this again: it generates even when no other conflict is left.
- **Pass over a file staged with its conflict markers still in it.** It names the file and changes nothing.
- **Settle the other accepted baselines** (`token-contract.json`, `component-contract.json` and the rest). Each records a
  decision, so a person reads it.
- **Write the component-set count in `docs/public/guides/build-components.md`.** `regen.ts` writes that number, but a
  person writes the guide. If the merge moved the count, this puts the guide back, says NOT DONE and exits 1.
- **Hide a failed generator.** Nothing is staged and the conflicts stay open.

It imports nothing from this repo, because mid-merge any module can hold conflict markers.

## Test

`npx tsx tools/resolve-generated/test.ts` runs it on throwaway repos with stub generators, and holds its file list to
`regen.ts`'s. It is not in CI. A file missing from the list is refused by name, never settled wrongly, and CI's own
gates check every file it writes.
