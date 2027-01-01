# prism3-motion — the recipes

Part of the `prism3-motion` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Recipes

Each recipe names its tracks (what moves), its tokens and its reduced form. Every one follows the
rules in `rules.md`; where a recipe needs a value the tokens don't hold yet, it says which gap.

### Dialog

Patterns `dialog/enter` and `dialog/exit`, and `dialog/bottom/*` and `dialog/end/*` for the other placements.

| Track | Enter | Exit |
|---|---|---|
| Backdrop | opacity, on `motion.preset.surface` | opacity, on `motion.preset.surface.exit` |
| Panel, centered | opacity and a scale from a little under full size (R10), on the backdrop's preset | the reverse, on the backdrop's preset |
| Panel, bottom sheet or full screen | slides up from the bottom edge, on the backdrop's preset | slides back down, on the backdrop's preset |
| Panel, end panel | slides in from the end edge, on the backdrop's preset | slides back out, on the backdrop's preset |
| Content | fades in, on `motion.preset.fade` | fades out, on `motion.preset.fade.exit` |

The backdrop always plays on its panel's preset, so the two never drift apart.

**Reduced:** the backdrop and every panel placement fade only, with no slide and no scale, on
`motion.preset.surface.duration-reduced` opening and `motion.preset.surface.exit.duration-reduced`
closing; the content fades on `motion.preset.fade.duration-reduced` and
`motion.preset.fade.exit.duration-reduced`.

Move focus into the dialog when it opens, without waiting for the enter to finish.

### Accordion

Patterns `accordion/expand` and `accordion/collapse`.

| Track | Open | Close |
|---|---|---|
| Panel height (the R5 exception) and opacity | the `expand` preset | the `expand` preset's exit half |
| Indicator glyph turn | `motion.preset.move` | `motion.preset.move` |

The panel grows and shrinks where it already is, so it opens on `expand` and closes on `expand`'s exit
half, both on the in-place curve (R2). Bind `motion.preset.expand.duration` and
`motion.preset.expand.easing` (or `motion.preset.expand.transition`) to open, and
`motion.preset.expand.exit.transition` to close. By default both play on the `normal` step with the
`default` role. A brand can re-point either one at another step, curve or spring, and the panel follows.

**Reduced:** the height changes at once; the panel's fade stays, on
`motion.preset.expand.duration-reduced` opening and `motion.preset.expand.exit.duration-reduced`
closing (R3). The indicator swaps without turning.

### Tabs indicator

Pattern `tabs/select`.

| Track | On a selection change |
|---|---|
| Underline | travels from the old tab to the new one, as a transform, on `motion.preset.move` |
| Panels | the outgoing panel fades out under the incoming one, on `motion.preset.crossfade`. Panels never slide sideways. |

**Reduced:** the underline snaps to the new tab; the incoming panel fades in on
`motion.preset.crossfade.duration-reduced`.

### Toast and banner

Patterns `toast/enter` and `toast/exit`.

| Track | Enter | Exit |
|---|---|---|
| Toast | slides up by `motion.distance.nudge` and fades in, on the `fade` preset | fades out, on `motion.preset.fade.exit` |
| Banner | fades in, on the `fade` preset; its space is reserved first, so nothing below jumps | collapses its height and fades, on `motion.preset.fade.exit` (the R5 exception) |

A replacement toast plays the exit, then the enter.

**Reduced:** fades only, on `motion.preset.fade.duration-reduced` arriving and
`motion.preset.fade.exit.duration-reduced` leaving (R3). The banner's height changes at once.

### Spinner, delayed show

| Step | Tokens |
|---|---|
| The host waits before mounting it, so a quick response never flashes one | `motion.delay.show` |
| It fades in on mount | `motion.preset.pop` |
| It turns, at constant speed, until the work ends | `motion.duration.spin` per turn, `motion.easing.linear` |
| The least time it stays once shown, so a fast result doesn't flash it | `motion.delay.min-show` |

**Reduced:** it turns slower on `motion.duration-reduced.spin` and never stops while the work runs;
the fade-in stays, on `motion.preset.pop.duration-reduced`.

### Progress

| Step | Tokens |
|---|---|
| The wait before it shows, so a fast task shows nothing, and the least time it stays once shown | `motion.delay.show` and `motion.delay.min-show` |
| The fill moves to each new value | `motion.duration.moderate`, `motion.easing-role.default` |
| An indeterminate bar sweeps its segment across the track, until the work ends | `motion.duration.sweep` per pass, `motion.easing.calm` |
| An indeterminate ring turns its arc, until the work ends | `motion.duration.sweep` per turn, `motion.easing.linear` |
| At complete or error, the fill's color crossfades | `motion.duration.fast`, `motion.easing-role.default` |

**Reduced:** the fill moves on `motion.duration-reduced.moderate`.
The sweep and the turn slow to `motion.duration-reduced.sweep` and never stop while the work runs
(R7, R8).

### Badge

| Track | Enter | Exit |
|---|---|---|
| Count or dot | fades in and scales up from a little under full size (R10), from the corner it is anchored to, on the `fade` preset | fades out and scales down toward its anchor, on `motion.preset.fade.exit` |
| A changed count | only the number changes, on `motion.duration.normal` with `motion.easing-role.default`; the pill doesn't move | — |
| Status label | no motion | no motion |

A badge doesn't pulse: none of its states loops (R8).

**Reduced:** a count or dot fades only, with no scale, on `motion.preset.fade.duration-reduced`
entering and `motion.preset.fade.exit.duration-reduced` leaving (R3); a changed count's number fades
on `motion.duration-reduced.normal`.

### Selection controls

| Control | Track | On a change |
|---|---|---|
| Checkbox | the check glyph draws in as a stroke while the fill crossfades | `motion.duration.fast`, `motion.easing-role.default` (R6) |
| Radio | the dot scales in from a little under full size (R10), the previous choice's dot scales out, and the ring's color crossfades | `motion.duration.fast`, `motion.easing-role.default` (R6) |

The focus ring on each of them, and on the switch and the segmented control, follows the focus
recipe below.

**Reduced:** nothing draws, scales or travels. The glyph, the dot, the thumb and the pill take their
new place at once, and the color change fades on `motion.duration-reduced.fast`.

### Switch and segmented control

Patterns `switch/toggle` and `segmented/select`.

| Control | Track | On a change |
|---|---|---|
| Switch | the thumb travels across the track as a transform, and the track's color crossfades with it | `motion.preset.move` |
| Segmented control | the pill travels to the new option as a transform, as the tabs underline does, and the labels change color with it | `motion.preset.move` |

**Reduced:** the thumb and the pill take their new place at once, and the color change fades on
`motion.preset.move.duration-reduced`.

### Focus

The focus ring appears at once and leaves at once. It never animates in. A keyboard user needs to
see where focus landed the moment it lands, and a fade or a grow delays that. No `motion.*` token
applies: the ring binds `focus.ring.width`, `focus.ring.offset` and `color.border.focus`, and none of
them transitions. The control under the ring keeps its own state change (R6).
