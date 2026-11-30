## (2026-11-29) — Animation styles: entries found by the animation's styleId, not its label (#4690)

On a real Figma host (Mac JOB 107, plugin 0.240.0 dev build), Apply Theme wrote all 59 animation styles with **0 entries**
and 65 misses, one per entry, each "this Figma has no 'Opacity' animation …". JOB 105 (the motion screenshots) waited on it.

### The cause: our bug, not a host limit

- **The API is real and present.** `figma.motion.figmaAnimationStyles()`, `createCustomAnimationStyle()`,
  `getLocalCustomAnimationStylesAsync()` and `CustomAnimationStyle.addAnimationEntryAsync(styleId, props)` are all in
  `@figma/plugin-typings` 1.141.0 (Motion is marked Beta there). The host passed `supportsAnimationStyles`, and 59 styles
  were created, so the API answered.
- **The seven are ids, and the executor matched names.** `Position`, `Scale`, `Rotation`, `Size`, `Opacity`, `Path`
  and `TextStagger` were each passed as the **first argument** of `addAnimationEntryAsync` in both app checks on #2857:
  `addAnimationEntryAsync('Position', …)` on 2026-11-24, and on 2026-11-26 the refused kinds answered
  "No available animation found with presetId". So they are each animation's `styleId`. The executor keyed the host's
  list by `name`, a label the checks never recorded. On the real host no label matched, so every one of the 65 entries
  missed and every style stayed empty.
- **The shim agreed with the bug.** It gave each animation an opaque id (`A:0`…) and used the seven as **names**, the
  exact opposite of the host. So `test-write-animation-styles.ts` passed against a host that does not exist.
- **Figma's docs don't settle the labels.** The docs pages for `figma-motion`, `Motion` and `CustomAnimationStyle` type
  `styleId` and `name` only as strings, list no built-in animations and give no example values.

### The fix

- **`write-animation-styles.ts`** keys the host's animations by `styleId`. `FIGMA_ENTRY_KINDS` is unchanged: its seven
  values were always ids.
- **A host that lists none of the plan's animations** (an empty list, say, which the Beta API could return) is now
  caught up front. It creates no style, logs no per-entry miss, and Apply Theme's summary says so in one line:
  "Animation styles: none written. This Figma lists none of the animations they're built from (Opacity, Scale,
  Position, Size, Rotation)." (the owner's wording, AS-4690-2 A, 2026-11-29; skipping is AS-4690-1 A). The report
  carries `listed`, how many animations the host did list. If the host lists one of them, the stage goes on as before,
  and each kind it lacks is a named miss.
- **The shim now models the host:** the seven are `styleId`s, each `name` is a stand-in label that differs from the id
  (`LABEL_OF`, since the real labels were never recorded), and an unknown id throws the host's own "No available
  animation found with presetId". The style guide still shows each entry's label, as Figma shows it.

- **One entry the host refuses is one miss** (review should-fix 1). Every entry now reaches the real host, some with
  props no check has tried there, and `apply-theme.ts` calls the stage with no `try`. A throw from
  `addAnimationEntryAsync` is now caught per entry and named: "<style>: the <kind> entry ('<Animation>') was not
  added, Figma refused the write (<class>: <host message>)" (naming Figma's reason is AS-4690-3 A). The reason is in
  `failureDetail` form after "Figma refused the write (", a head Report a problem already cuts at (#4253), so the
  report keeps only the class; `test-report-redaction.ts` holds the line. The other entries are still
  written, and Apply Theme goes on to save the brand.

### Checked

- `test-write-animation-styles.ts`: four new checks (#4690), and every apply runs through a wrapper that turns an escaped throw into a named failure, and every check before them still holds.
- **Mutations, each failing by name:**

  | Mutation | Fails |
  |---|---|
  | `main`'s executor, unchanged, against the corrected shim | `#4690: every entry is added by the animation's styleId, not its label, so no style is empty (0 entries; empty: 59)`, the JOB 107 result exactly, with 65 misses |
  | the lookup keyed by `name` again | `every expected animation style is written … (0 written, 59 expected …)` |
  | the up-front check removed | `#4690: a Figma that lists none of the animations creates no empty style and says so once (59 styles, 65 misses …)` |
  | the per-entry catch removed | `#4690: an entry the host throws on is a named miss, and every other entry is still written (threw: …)` and `#4690: Apply Theme completes and saves the brand when the host throws on one animation entry …` |

**Trap.** A shim that agrees with the code passes forever. This one was typed from the checks' *list*, but not from the
*argument position* the checks used. When a host check names an identifier, record which argument or field it went in.

### Scale entries in Figma's own props (Mac check on #4694)

The owner's Mac check (head dc6e1caf2, issue comments 7260597183 and 7260611251) passed: 59 styles, 65 entries, 130
bindings, a clean re-apply. It found 12 misses where 9 were expected. The 3 extra ones were "the 'Scale' animation has
no 'scale' property", on `Dialog / enter / panel`, `Dialog / exit / panel` and `Popover / open`. So those entries
played Figma's default, scaling in from 120%, not the token's start scale.

- **What the host has.** `figmaAnimationStyles()` lists Scale's props as `type, axis, amount, wStartWithDivider,
  wEndWithoutDivider, hStartWithoutDivider, wEndWithDivider, hStartWithDivider, hEndWithoutDivider, delay, duration,
  easing`. Its default is `type: scaleIn, amount: 120`, with width and height going from 120 to 100. Each animation's
  `name` is a localization key (`motion.preset_name.scale`), not a label.
- **The mapping (`FIGMA_SCALE_PROPS`).** `amount` is the scale the element moves away from, as a percent. The engine's
  `scale` is that same value as a fraction (0.96 becomes 96). An enter writes `scaleIn`, with every start field at the
  token's percent and every end field at 100. An exit writes `scaleOut`, starting at 100 and ending at the token's
  percent. Every field is written, with and without its divider, because the check didn't show which ones Figma plays.
  `scaleOut` and the exit's direction haven't been seen on a host yet, so a Mac check confirms them.
- **The half comes from the engine.** `AnimationStyleRow` now carries `half`. A preset's `.exit` suffix isn't
  reliable for this: `accordion/collapse` is an exit on `expand`.
- **The shim lists the real props and names** (`HOST_PROPS`, `HOST_NAMES`). The old shim listed no props, so its
  host accepted `scale` without complaint, the same agreement with the code as the label bug above.
- **Checked.** A new arm asserts that the three Scale entries carry 96/96/95 in Figma's props, in on an enter and out
  on an exit. The miss count is 9 again. Mutations, each failing by name: writing `scale` again fails the new arm and
  `… 9 in all (… 12 misses)`, which is the Mac result exactly; always writing `scaleIn` fails the new arm on
  `Dialog / exit / panel`; the old executor with the old prop-less shim fails the new arm.

**Trap.** A shim with no props list treats every property as accepted. The real host lists them, so a stand-in host
has to list them too.

### Opacity entries fade by the pattern's half (the owner's replay, 2026-11-30)

The owner played the two test frames on the Mac (#4719, comment 7283745987). The enter was right. The exit,
"Dialog / exit / panel / default", shrank correctly but **faded in from empty**. The executor wrote `type` and the
start and end fields by half for a Scale entry, but only duration and easing for an Opacity entry, so every fade played
the host's default, `fadeIn`.

- **What the host has** (the Mac probe on #4694, comment 7283831907). Opacity lists `type, amount, startFrame,
  endFrame, delay, duration, easing`. `type` is `fadeIn` (0 → 1), `fadeOut` (1 → 0) or `custom`. `amount` (default 0)
  is the opacity at the faded end. `startFrame` and `endFrame` are read only by `custom`.
- **The mapping (`FIGMA_OPACITY_PROPS`).** An enter writes `fadeIn` and an exit `fadeOut`, through the same `takes()`
  check as every other prop. `amount` is not written: no motion token holds a start or end opacity, so the host's 0 is
  the token's value too. A `change` half (`Tabs / select / panel`, a cross-fade) writes no `type` and still plays the
  host's default; which way it should play is held for the owner.
- **The shim refuses a `type` outside Opacity's enum** (`HOST_ENUMS`), as the host would.
- **Checked.** Three new arms: the dialog panel's exit is `fadeOut` and its enter `fadeIn`, with no other Opacity prop
  written; every exit's Opacity entry is `fadeOut` (24 of 24), and every enter's `fadeIn` (24 of 24), with the exit and
  enter patterns typed in the test rather than read from the plan's `half`. Mutations, each failing by name: always
  writing `fadeIn`, and swapping enter and exit.
- **The held `change` row is pinned** (fix-delta review S1, comment 7286293204). A fourth arm asserts that both
  `Tabs / select / panel` Opacity entries, default and reduced, are exactly `{}`, typed by hand, so the owner's answer
  lands as an edit to that arm. Mutation, failing by name: writing `fadeOut` on the `change` half too.

**Trap.** Fixing one entry kind's direction doesn't fix the others. When a host default plays one way, check every
kind that has a direction.
