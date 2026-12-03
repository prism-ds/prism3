## (2026-11-28) — Motion editor PR 4: reduced motion and Compare (#4571)

The fourth of the motion editor's build PRs (`docs/superpowers/motion-editor-proposal.md` §5 row 4, §3.3 and §3.4), on
the owner's decisions on #4571 (all A). The stage on Theme › Motion gains two switches beside Slow motion.
On #4680 (2026-11-29) the owner approved the strings as A, except the fade row's word, which is B ("fades
instead"), and Q-ME4.1 to Q-ME4.6 all A as built (4.4 A: the loops come in a follow-up PR).

**Reduced motion** plays the stage as it plays under `prefers-reduced-motion`, whatever the viewer's OS says. Each track
plays as its reduced kind says (`reducedKindOf`, Q-PT11 A): keep moves as it would, on the preset's `duration-reduced`;
fade holds the element where it is seen and fades it instead; off jumps to its end. The timing is the one phase 3's
"… / reduced" Figma styles bind (`figma-animation-styles.ts`): `duration-reduced`, with the preset's own easing and
delay, so the switch previews what those styles hold and needed no owner call. On the timeline an off track draws no bar
and grays out, a fade track reads "fades instead", and the bars are the reduced durations.

**Compare** splits the stage into "This brand" and "Default", both playing from one Play on one time axis. The default
is Q-ME5 A's: Prism3's default motion at this brand's tempo, the engine run again on the last good input with every
motion lever dropped but the tempo, the brand's and each mode's (`state/motion-default.ts`). It is built only while
Compare is on (one engine run, about 8ms). A brand track that plays otherwise than the default's (another preset,
duration, curve, delay or reduced kind) is marked "changed"; the Reset that undoes it is the preset row's on the
levers, as PR 2 built it.

Both switches are view state in `preview/motion.ts`, like Slow motion, and never touch the brand. A switch repaints as
a mode change does, so it plays nothing by itself, and Reduced motion starts off whatever the OS says: the OS still
decides only whether the stage plays by itself (D9 A).

### The gates

`test:plays-the-data` gains three arms, every expected value from an emission and never from Studio code:

- **Reduced.** In every brand and mode, with the switch on, each track's kind is read from the agent file's
  `motion_patterns` (`reduced`), and its timing from `motion.preset.<path>.duration-reduced` with the preset's own easing
  and delay. Keep: each property it moves is on that timing. Fade: the element's opacity is, its own properties don't
  transition, and the opacity is moving after Play. Off: its properties don't transition. The timeline shows each kind
  (`data-reduced`, no bar for off, the "fades instead" and "off" words), at rest and after Play, for the specimens too.
- **Compare.** The default side is held to a second emission: the brand's design.md with every motion lever dropped
  but its tempo (the gate's own reading of Q-ME5 A), compiled by the same CLI. Each side's transitions are its own
  emission's, one Play sets both running, a brand row is marked changed exactly where the two emissions differ, and
  both sides share one time axis. The fixture runs it in every mode, and with Reduced motion on in its first mode; each
  example in its first mode, prism3 marking nothing.
- **#4676 item 1, closed here** because the reduced timeline rewrote the code it holds: each bar starts at its emitted
  delay and is as long as its emitted duration, as a share of the longest, within 1px. (#4685 closed item 2, the chip
  labels, with the owner's wording in its one `CHIP_LABELS` table; this PR's merge of `main` keeps that table alone.)

`test-chrome.mjs` section 4571: on web, turning the switches on and off leaves the persisted brand byte-identical with
no write of `prism3:brandInput`, and a tempo edit then writes it (so the count can see a write); in the plugin, nothing
is posted toward the main thread. `test-motion-input.ts` holds `motionDefaultInput` against a typed literal, and holds
that it never changes the brand it is given.

Mutations, each committed first and each failing by name: `trackTiming` keeping the full duration under the switch
(1,258 checks, e.g. "prism3 light: pattern 'dialog/enter' track 'scrim.opacity' reduced at rest (opacity): duration
0.1s, got 0.3s"); every reduced kind played as keep (867, "… track 'panel.transform' reduced at rest (transform): off,
it does not transition, got 0.1s"); Compare's default built without the brand's tempo, Q-ME5 B (945, "aurora light:
Compare: default side: pattern 'dialog/enter' track 'scrim.opacity' at rest (opacity): duration 0.24s, got 0.3s");
every bar at `left: 0; width: 100%` (269, #4676 item 1); and the Reduced motion switch writing a preset slot (`#4571 web: the Reduced motion and Compare switches write nothing to the
brand (2 writes of prism3:brandInput …)`).

The proportion arm also caught a real defect while this was built: with Compare on, a side's label column, carrying
"changed", took the whole half-width and the lane collapsed to 0px (72 failures, all the fixture's). The lane now has a
72px floor, and inside a side the names and labels wrap.

Review fix: the off row's text was `--faint` at `opacity: .6`, about 2.48:1, under the 4.5:1 text floor, and no probe
reached the Reduced motion state. It now reads at `--faint` alone (about 5:1); the missing bar and the word "off" still
show the state. `test:smoke`'s Motion sweep now also measures the stage with Reduced motion and Compare on, on
surface's 'dialog/enter' (which has an off track), in every brand: every off row's label must be among the nodes it
measured, and every chrome text node holds 4.5:1. The off row back at `opacity: .6` fails it by name in all three
brands ("Prism3 / Motion / Reduced motion, Compare: every one of 228 chrome text nodes meets WCAG 1.4.3 … span.mo-tl-ms.mono
"surface · off" at 2.47:1"). (`test:chrome`'s probe leaves the Motion preview to `test:smoke` by design, so it could not
reach the row.)

### Traps

- Reduced durations are 100ms or less, so "is it running" must be read straight after Play, before any slower check.
  The fade arm presses Play again for that reason.
- With Compare on there are two of every moving element, so every reader in the gate filters by `data-motion-side`.
- Not built: the spinner's and the progress sweep's reduced loops (§3.3's third bullet). The stage draws no loop, so
  where one would play is the owner's (Q-ME4.4 on the PR).
