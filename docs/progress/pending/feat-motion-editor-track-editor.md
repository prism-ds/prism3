## (2026-11-29) — Motion editor PR 5: the track editor (#4571)

The fifth of the motion editor's build PRs (`docs/superpowers/motion-editor-proposal.md` §5 row 5, §4.3 and wireframe
B), on the owner's answer Q-ME7 A ("Yes, from the timeline, behind the 'this element or everywhere' choice"). On Theme ›
Motion, a track's name on the stage's timeline, or its bar, opens a small panel under the timeline. The panel holds the
track's preset, its distance (a slide's, as a token or px), its start scale (a scale's) and its reduced kind. Every
list is read from what the engine checks: the presets a half may play on, `trackTargets` for distances and kinds. The
engine's own value is marked "(default)".

**The one question.** Picking another preset asks "Change toast · transform only, or fade everywhere it plays?" (DRAFT
copy; an exit track names its half "fade exit", as the preset rows title it):

- **The track only** is a track override, `motionPersonality.patterns.<pattern>.<element.property>.preset`. Picking
  the engine's own preset back clears it.
- **Everywhere** is a lever change. The track's preset half is pointed at the slots the picked half resolves to, through
  the preset rows' own writer (`motion-input.ts`), so the spring rule holds, and only the slots that move are written:
  one whose target is the half's own default is reset, never stored. The button names the reach ("fade everywhere · 8
  patterns"). An entering half's reach includes its exit half's patterns, whose unset duration follows the entrance as
  resolved (`patternsReachedBy`, as the Used by row counts it); an exit half's reach is its own patterns. The preset
  row's Reset on the levers undoes it.

Distance, start scale and reduced kind are the element's own (Q-PT9 A, Q-PT10 A, Q-PT11 A), so they're always an
override. Tracks are brand-wide, as preset slots are (§4.1): previewing any mode but Light, the panel's controls are
disabled under one line saying so. A value the engine refuses comes back in its own words through the last-good rule.
For example, every track of a pattern off breaks R7.

**A trap for whoever edits the writer.** A track key holds a dot (`toast.transform`), so `setPath`'s dot split would
nest it (`{"toast":{"transform":…}}`), which the engine refuses as an unknown track. `state/track-input.ts` writes the
patterns map whole instead, and prunes an emptied track, pattern, `patterns` and `motionPersonality`, so a reset brand
is byte-identical to one never edited.

**What isn't here, and why.** The proposal's §2.1 says each lever the editor exposes needs a `levers.ts` manifest
entry. `motionPersonality.patterns` has none, because a manifest lever must have a searchable lever block in the levers
pane (#3093's sweep). A block there isn't in the wireframes, so that's the owner's call, in the PR. The engine diff is
re-exports only (`MOTION_PATTERNS`, `trackTargets`, and `MOTION_PRESET_DEFAULTS` with `exitStepOf` for the
"everywhere" write's defaults), with no behavior or emission change, so no engine change note is owed.

### The gates

- **`test-motion-input.ts`**, sections 5 and 6 (25 new assertions, 34/34). Every expected write is a JSON literal, and
  every "the engine plays it" reads `brandTheme`'s own resolved patterns or presets:
  - each field of a track override, with the key written whole;
  - an override moves one element only;
  - R7 is refused in the engine's words, and the refusal clears;
  - a reset prunes back to the loaded bytes;
  - "everywhere" writes only the preset's slots that move and no override, for an exit half too, and for a
    spring-eased source the spring alone;
  - "fade everywhere as pop" re-times fade's exit half too (fast to instant), in the four exit patterns that play it.
- **The round-trip arm.** A brand carrying track overrides of every field goes through `toDesignMd`, then Studio's own
  import (`validateDesignMd`). It comes back as the same brand (canonical JSON) and plays the same motion.
- **`test-store.ts`.** The #3878 prune list gains the track writer: set, then reset, leaves the brand byte-identical
  and not dirty.
- **`test-chrome.mjs` section 4571, both hosts.**
  - The panel opens from the track's name, offering the twelve entering halves, the distances and the kinds, each with
    the engine's own marked.
  - The question reads as typed, with fade's reach of 8; an exit track's names "fade exit", with a reach of 4.
  - On web, "This toast only" writes the one override and no slot, "everywhere" writes fade's slots and no override,
    and each Reset returns the brand to the one loaded.
  - Previewing Dark, all four controls are disabled under one line, and on web a distance set in Light shows as the
    brand's value, read-only.
- **`test:smoke`'s Motion sweep.** One more state per brand: the same stage with a track's editor open. The panel's
  heading and labels must be among the nodes the probe measured, every chrome text node holds 4.5:1, and every form
  control inks its value at its bar.

Mutations, each committed first and restored with `git reset --hard`, each failing by name:

- the writer goes through `setPath` → `#4571 a track's preset writes motionPersonality.patterns['toast/enter']['toast.transform'].preset, the key whole, …`;
- "everywhere" written as a track override → `#4571 fade everywhere as pop writes fade's slots …`, in both the store
  arm and the chrome arm;
- design.md dropping `motionPersonality.patterns` → `#4571 a track edit exported as design.md and imported back is the
  same brand`;
- the panel left editable in Dark → `#4571 web: previewing Dark, every track control is disabled under one line`, and
  the same for figma.
- the reach counted by exact name → `#4571 web tracks: a preset change asks this element or everywhere, with fade's
  reach, its exits included`, and the same for figma;
- the read-only distance read from the Light-only setter → `#4571 web: previewing Dark, the distance shows the brand's
  space.400 read-only, not the default`;
- the panel's labels inked at `opacity:.35` → `Prism3 / Motion / a track's editor open: every one of 233 chrome text
  nodes meets WCAG 1.4.3 … label.mo-slowmo "Preset" at 1.63:1`.

**The plugin size ceiling.** The plugin's release `ui.html` is 2,627,841 B, 2,841 B over its 2,625,000 B ceiling: this
PR adds 7,028 B to main's 2,620,813 B (the review fixes added 651 B). The owner answered Q-ME5.7 A (2026-11-29): raise
`plugin-release-ui` and `plugin-offline-ui` to 2,650,000 B. That raise isn't in this push and lands separately.
