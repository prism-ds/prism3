## (2026-12-02) — Animation styles: plain slashes, renamed in place (#4764)

Owner decision B (2026-12-01): animation style names drop the spaces around their slashes, so `Toast / enter / default`
becomes `Toast/enter/default`. Figma's animation style picker does not group on `/` today, so the spaced name read as
one long name. Plain slashes match every other Prism3 variable and style, and fold into folders with no rename if Figma
adds grouping later.

### Step 1: how Apply Theme finds a style

**By name.** `applyAnimationStylesPlan` keyed the file's styles by `name` and created one for any row it did not find.
The ownership mark is written on each style but never read to find one. So changing the separator alone would have
added 59 new styles beside the 59 old ones. Every frame would have kept playing an orphaned old style, and a re-apply
would never have updated it again.

### The fix

- **The engine** (`figma-animation-styles.ts`) joins a name's segments with `ANIMATION_STYLE_SEPARATOR` (`'/'`).
  `formerAnimationStyleName` gives the old spelling, the same segments joined by `' / '`.
- **The executor** (`write-animation-styles.ts`) looks for a row it can't find under its new name under its former
  name. A style it finds there is renamed in place, so it keeps its id and key, and every frame that plays it still
  does. The result counts these in `renamed`. The summary line is unchanged: a rename creates nothing, so it reads
  `59 (+0)`.
- **The style guide** reads the folder, the `default`/`reduced` leaf and the token cell with the same separator.
- **Not handled:** a file that holds both spellings of one name, which only a hand copy could make. The new name wins,
  and the old style is left alone with its frames.

### Tests

- `packages/engine/test.ts` checks `Toast/enter/default` and `Dialog/bottom/exit/panel/reduced` verbatim, that no name
  holds a space, and the former spelling of both.
- `apps/plugin/test-write-animation-styles.ts` updates every typed name. It adds a unit arm: a file seeded with all 59
  styles under their former names is renamed in place, with none created, none duplicated and every id kept. A frame
  playing `Toast / enter / default` then plays `Toast/enter/default` with the plan's entries. A second arm runs the whole
  Apply Theme on the file shim over the 59 former names. It ends with exactly 59 styles, all with new names, none
  duplicated, and the frame still playing its animation.
- Two mutations each fail by name: the spaced separator restored, and the migration dropped.

The component executor walk (`lint-executor-revision`) does not reach `write-animation-styles.ts`, so
`EXECUTOR_REVISION` stays at 77. A Mac check for a real host is in the PR body.
