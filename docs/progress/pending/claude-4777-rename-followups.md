## (2026-12-02) — Animation style rename follow-ups: both separators read, ownership checked (#4777)

The follow-ups from the #4776 review (two should-fixes and three nits). Owner decision B on #4776: Apply Theme's
summary prints no renamed line for animation styles, so none is added.

### The style guide reads either separator

`planAnimationStyles` (`apps/plugin/src/style-guide.ts`) read only the plain-slash names, so on a file an earlier build
themed (spaced names, before Apply Theme renames them) the table fell to 3 rows and 0 styles. Each style's name is now
read through `FORMER_ANIMATION_STYLE_SEPARATOR` before the folder and leaf split, so a file under either spelling draws
the same 35 rows (32 with a style) under the same table key. Where a file holds both spellings of one name, the
plain-slash style wins, as it does on Apply Theme.

### The rename checks ownership

`applyAnimationStylesPlan` (`write-animation-styles.ts`) renamed any local style under a former spaced name. It now
renames one only when it carries Prism3's ownership mark (`isMarkedOwned`). A style without it is left under its name,
and the row gets a new style. The mark alone decides, with no description fallback: every animation style Prism3 wrote
carries it, since the stage came after #1884. The #1040 pass (`rename-styles.ts`) is not reused: it renames by a
recorded rule table, one rule per name, and this is one rule (the separator) over every name.

### Nits

- `renamed` is in `main.ts`'s data report.
- The historical spaced name quoted in `write-animation-styles.ts` is gone.
- Correction to #4776's entry: a hand copy is not the only way a file can hold both spellings. A teammate on an older
  build who re-applies after this build has run creates the spaced names again. The plain-slash name still wins, and the
  style guide now draws one row for each.

### Tests

`apps/plugin/test-write-animation-styles.ts` adds three `#4777` arms: the style guide over spaced names (35 rows, 32 with
a style, typed by hand), a file holding both spellings, and an unmarked `Toast / enter / default` left untouched. The
#4764 seeds now carry the ownership mark, as every style an earlier build wrote does. Two mutations fail by name: the
planner reading only the new spelling, and the ownership check dropped.

No engine code changes, so no engine change note. The executor walk (`lint-executor-revision`) does not reach either
file, so `EXECUTOR_REVISION` is unchanged.
