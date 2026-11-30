## (2026-11-30) — Motion editor PR 7: plugin parity (#4571)

The last of the motion editor's build PRs (`docs/superpowers/motion-editor-proposal.md` §5 row 7), on the owner's
Q-ME4 A (#4571, 2026-11-27: "the plugin is in scope, on the same UI: web first, then one parity PR"). The plugin runs
Studio's UI whole, so the editor (presets, the stage and its timeline, Reduced motion and Compare, the track editor,
brand curves) was already in the panel, and `test-chrome.mjs` section 4571 already drove it on the `figma` host, at
1280×900. What no suite reached was the panel's own two facts: its sizes, and where its brand comes from and goes to.

### What the panel's sizes broke, and the fixes

The panel opens at 1280×900 and resizes down to 380×420 (`MIN_SIZE`). Below 560 the frame is narrow (Settings or
Preview). The levers pane is snug (under 480, `LEVERS_SNUG_MAX`) from about 1210 wide down to 560, and again below
about 540. Measured in the built `dist/ui.html` at 380, 520, 760 and 1280:

- **The preset and easing pickers lost their value.** Each slot's picker sat beside its name on two equal columns, so
  in a snug pane the button was 54 to 67px and read "durat… · 200ms" and "decele…". In a snug pane the picker now sits
  under its name (`chrome.css`), as a fill row's does (#3553 M2 A) and a Type size row's does at the narrow tier, so
  "easing-role.enter · decelerate" shows whole.
- **The timeline ran past the pane.** The preview's nested cards leave the stage about 160px wide at the 380 floor
  and about 206px at 760, and the timeline's three columns need 262. So each row's "fade · 200ms" ran past the stage,
  and at 380 22px past the viewport. The stage and each Compare side are now
  containers (`styles.css`), and a timeline under 260px puts each lane on a line of its own under its name and label.
  Every lane spans the same full width, so the rows keep one time axis (§3.2) and `test:plays-the-data`'s axis and
  proportion arms hold unchanged.
- **Compare's sides ran past the pane.** The sides already stack where they don't fit (PR 4), but each kept a 240px
  floor in a 160 or 206px stage. The floor is now `min(240px, 100%)`.
- **The track panel's selects collapsed.** A select took 100% of a label that sized to its content, so Distance read
  "dist" and Reduced "off (". A label now wraps its select under its words when both don't fit, and the select sizes
  to its options up to the panel's width (as it did at 1280). Under 260px each field takes the panel's width, and the
  question's buttons wrap their words rather than run past the panel.

These are layout calls the wireframes don't settle at the panel's sizes, so they're in the PR as Q-ME7.1 to Q-ME7.3,
each built as A. No string is new.

### What the panel's brand path needed: nothing, now held

In the plugin a motion edit lives in the panel until Update file's Theme step posts `apply-theme` with the brand. The
main thread writes the variables and animation styles from it and stores it in the file (`persistInput`), and the next
open restores it (`restore-input`). `test:roundtrip` and `test:readback-parity` already cover what Apply Theme writes.
The panel's two ends of the path had no arm, and both held.

### The gates

- **`test:verdict`** (`test-build-verdict.mjs`, `#4571 PR 7`): at 1280 and at 380, a preset slot picked on the
  levers, a brand curve added and a track override set from the timeline, each through its own control, are in the
  brand Update file's Theme step posts. The expected `motionPersonality` is a typed literal. The floor goes from 425 to
  430.
- **`test:start`** (`test-start-screen.mjs` §10): a file holding motion edits (a preset slot, a brand curve, a track
  override) opens with them on Theme › Motion. At 1280×900, 760×900 and 380×640, it holds:
  - every preset and easing picker shows its token and value whole;
  - a real pointer drag of a curve handle writes the point it lands on;
  - every timeline row, and with Compare on both sides, sits inside the stage;
  - the track panel asks this element or everywhere, in the approved words, with every control inside the panel;
  - each of the panel's selects shows its choice whole, or takes the panel's whole width;
  - nothing scrolls the page sideways.
- **`test-persist.ts`** (plugin `test`): the same three edits come back from the file as stored, through the real
  serialize and guard.
- `lint:live-css` re-accepted for the new rules.

Mutations, each committed first (in a worktree of its own) and restored with `git reset --hard`, each failing by name:

- the snug rule for the preset and easing rows dropped → `#4571 PR 7 760×900: every preset and easing picker shows its
  token and value whole`, and the same at 380×640;
- the timeline's container rule dropped → `… every timeline row sits inside the stage` and `… with Compare on, both
  sides sit inside the stage`, at 760 and 380;
- Compare's floor back at a bare 240px → `… with Compare on, both sides sit inside the stage`, at 760 and 380;
- the track labels no longer wrapping → `… each of the track panel's selects shows its choice whole, or takes the
  panel's width`, at 760 and 380;
- the question's buttons no longer wrapping → `… every control and line of the track panel sits inside it, the
  question asked`, at 760 and 380;
- the Theme step posting the brand without `motionPersonality` (`write-adapter.ts`) → `#4571 PR 7 1280: Update file's
  Theme step posts the motion edits made in the panel …`, and the same at 380;
- `persistInput` storing the brand without `motionPersonality` → `#4571 PR 7 persist: a preset slot, a brand curve and
  a track override come back from the file as stored`.

Dropping the select's `width: auto` alone fails nothing, and that's right: it keeps a select the width of its options
where there's room, as at 1280 before, and the wrap is what keeps it whole.

### The plugin size ceiling

Release `ui.html` is 2,631,945 B and offline 2,619,231 B, each 1,206 B over `main` `6ecfd7af` (2,630,739 B and
2,618,025 B), under the 2,650,000 B ceilings by 18,055 B and 30,769 B. Both `main.js` files are unchanged
(2,322,833 B and 2,322,389 B). No raise is asked for.

### Traps

- The plugin's start suite restores a brand by message, which skips the file's serialize step. That's why
  `test-persist.ts` holds the three edits too.
- The track panel's Distance select still truncates where the stage is narrow ("distance.nudg…" at 380, and at 760):
  its longest option needs about 222px and the panel has 134 at 380 and 180 at 760. The native list opens with every option whole. Whether to shorten the option
  labels there is Q-ME7.3.
