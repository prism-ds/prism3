## (2026-12-04) — A test now holds that a build over a stale member leaves the as-built ledger as it was (#4909)

`buildComponents` (`apps/plugin/src/main.ts`) writes a def's as-built ledger entry only when the build counts no stale
member (`built.stale === 0`, #2909 Q2909.8 A: a set holding a member from another plan still is what it was). Found in
the review of #4907: no test checked that guard. With `&& built.stale === 0` dropped, every suite that touches the
ledger still passed. This adds the test. No source changes.

### The arm

Section 4 of `apps/plugin/test-fresh-file-due.ts`, which already builds Link (a set) and Icon (separate components,
#1012) through the real `main.ts` in the strict component shim. It is the one suite that reaches both ledger paths.
After the fresh-file steps:

- The root's ledger key is deleted, so the file holds Link and Icon with no record, like a file built before the
  ledger existed. One Link member and one Icon component lose their member stamp. A blank stamp is how an unstamped
  member reads (`planHalf`), and the build counts unknown provenance as stale.
- Link is rebuilt, then Icon. Each result counts `1 stale`. That checks the planting reached the guard, so the arms
  below cannot pass over a build that never got there.
- After each rebuild the ledger holds no entry for that def. Update file's read (`file-sets-request`) still reads both
  `unrecorded`.

The expected ids, states and the stamp namespace and key are typed into the test, not imported from the code under
test.

### Verification

- Mutation, on a `wip:` commit, restored with `git reset --hard`: dropping `&& built.stale === 0` from the ledger write
  fails `#4909 ledger/link`, `#4909 ledger/icon`, `#4909 due/link` and `#4909 due/icon`. Under the mutation, both
  sets read `current` while each still holds a stale member.
- The Icon path can produce a stale member in the shim. Its components go through the same member loop as a set's
  members (`write-components.ts`, the `existing` branch), so a blank stamp counts as stale there too.
- `suites.json` floor for the suite moves from 10 to 18. The new arms are registered in `packages/engine/test-arms/`.
