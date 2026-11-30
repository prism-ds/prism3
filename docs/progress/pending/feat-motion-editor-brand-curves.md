## (2026-11-29) — Motion editor PR 6: brand curves (#4571)

The sixth of the motion editor's build PRs (`docs/superpowers/motion-editor-proposal.md` §5 row 6), on the owner's
answer Q-ME6 A ("a curve editor that holds the engine's guardrails as you drag"). On Theme › Motion, a Brand curves
block sits under Easing per motion role. It adds a curve by name (as a copy of `standard`), edits one by dragging either
handle on its plot, with the arrow keys on a handle, or by typing its four numbers, and removes one. Each write lands in
the brand input, `motionPersonality.curves.<name>` (§4.1). The curve then appears in every role and preset picker and
on the preview's curve board, as an imported one always did. Curves are brand-wide: previewing any mode but Light, the
block is read-only under one line. All its copy is DRAFT.

**Refused before the write, in the engine's words.** Every write first asks the engine, through `motionRefusal`, a new
helper in `motion-editor.ts`. It runs the checks `brandTheme` runs on motion, in the same order: `buildMotion` (each
brand curve's guardrails, the roles, every preset slot), `resolvePatterns` and `modeEasings`. A refused edit writes
nothing and shows the refusal under its curve, kept until the next edit the engine takes. A refused drag holds the
handle at the last curve the engine took, then writes that curve on release. The editor has no refusal wording of its
own except one: a name the brand already has ("The brand already has a curve named 'brisk'.", DRAFT). The engine can't
see that case, because a JSON object can't hold a key twice.

**The engine diff is a move and an addition.** The modes' easing re-point check moved out of `theme-brand.ts` into
`modeEasings` beside `buildMotion`, unchanged, so a theme build and the editor run one copy. `motionRefusal` is new and
exported. No emitted file changes, so the change note is a patch.

**What isn't here, and why.** There's no rename: a rename would have to re-point every role, mode and preset slot that
names the curve, and that's a design call (in the PR as an owner question). As for the tracks in PR 5,
`motionPersonality.curves` gets no `levers.ts` manifest entry. A manifest lever needs its own searchable block, and
whether it gets one is the owner's.

### The gates

- **`test-motion-input.ts` section 8** (17 new assertions, 60/60 with `main`'s #4705 section 7 beside it). Each guardrail is a case that reads three things:
  - `brandTheme`'s refusal of the candidate brand, the whole engine, matched against the case's own pattern;
  - the editor's write (`setCurve`), which returns exactly those words;
  - the brand, unchanged.

  The cases are the name format, a built-in name, four numbers, x out of range, overshoot, a curve on `enter` edited
  to accelerate, a curve on a mode's `exit` edited to decelerate, and removing a curve that a mode's role, a role or a
  preset slot names. **Every guardrail is represented:** each `throw` in the engine's `checkBrandCurves` and
  `checkCurveForRole`, read from `theme-motion.ts`'s source, must match one case's refusal. A guardrail added to the
  engine fails there by name until it has an arm.
- **The round-trip arm.** A brand with an added curve, used on the exit role, goes through `toDesignMd`, then Studio's
  own import. It comes back as the same brand (canonical JSON) and plays the same motion.
- **`test-store.ts`.** The #3878 prune list gains the curve writer: add, then remove, leaves the brand byte-identical
  and not dirty.
- **`test-chrome.mjs` section 4571, both hosts.** The messages are typed literals. Each write is read back from the
  persisted brand on web.
  - Names the engine refuses, numbers it refuses (the field is put back), and a handle dragged above the plot: each is
    refused with the engine's own message, and nothing is written.
  - A real pointer drag of a curve on `enter` toward accelerating stops at the last curve the engine takes. The case
    checks that with a halfway-progress bisection of its own, and checks the handle is drawn where the brand holds it.
  - Removing a curve the enter role names is refused. With the role back on its default, Remove returns the brand to
    the one loaded.
  - Previewing Dark, the editor is read-only under one line.
  - Each handle is a slider with a value (ARIA 1.2): `aria-valuenow` is its x, in [0, 1], and its text gives x and y.
  - Each handle takes a pointer 12 px from its center, so its hit area is at least 24 px (WCAG 2.5.8). A transparent
    circle makes it, so the drawn handle doesn't change. Both hit circles come first and both drawn handles after
    them, so a drawn handle is on top of the other handle's hit area. With the handles 12.8 units apart
    (`[0.3,0,0.38,0.1]`), the element under each drawn center is that handle, and a press on handle 1's dot drags
    handle 1 only.
  - The keyboard: two `ArrowRight` presses on a handle write, and focus stays on it after each repaint.
    `Shift+ArrowDown` below 0 is refused in the engine's words, and nothing is written.
  - A name only `Object.prototype` has (`constructor`) isn't called the brand's own: the duplicate check is
    an own-property check. What the engine says of it is #4727.

Mutations, each committed first and restored with `git reset --hard`, each failing by name:

- the writer writes without asking the engine → `#4571 a name that is not lowercase letters, digits and hyphens: the
  editor refuses it before the write …`, and every case after it;
- the overshoot case deleted → `#4571 every guardrail the engine holds a brand curve to has an arm … (uncovered: y1 and
  y2 must be between 0 and 1; a curve that overshoots is a spring's job)`;
- design.md dropping `motionPersonality.curves` → `#4571 a brand with an added curve exported as design.md and
  imported back is the same brand`;
- the UI asking nobody (`curveRefusal` returns null) → `#4571 web curves: a name the engine refuses is refused before
  the write …` and `… a handle dragged above the plot is refused with the engine's overshoot message, and nothing
  moves`, and the same for figma;
- the Dark editor left editable → `#4571 web curves: previewing Dark, the curve editor is read-only under one line`,
  and the same for figma;
- `aria-valuenow` dropped → `#4571 web curves: each curve handle is a slider whose value is its x …`, and the same for
  figma;
- the hit circles dropped → `#4571 web curves: each curve handle takes a pointer 12 px from its center …`, and the same
  for figma;
- each hit circle drawn just before its own handle again (the order before the layering) → `#4571 web curves: with the
  handles 12.8 units apart, the element under each handle's drawn center is that handle` and `… a press on handle 1's
  dot drags handle 1 only`;
- the arrow keys moving without writing → `#4571 web curves: two ArrowRight presses on handle 1 write [0.32,0,0,1] …`;
- the duplicate check back on `in` → `#4571 web: a name only Object.prototype has is not "already the brand's"`.

**The plugin size ceiling.** With this PR, merged with `main` `c99dd3e6`, release `ui.html` is 2,636,160 B and offline
is 2,623,446 B. That `main` measures 2,628,528 B and 2,615,814 B, so each grows by 7,632 B. Both stay under the
2,650,000 B ceilings, about 14 KB short, so no raise is asked for.
