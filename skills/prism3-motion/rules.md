# prism3-motion — the rules

Part of the `prism3-motion` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## The rules

**R1. Every timing is a token.** A duration, a delay, a curve or a spring is a reference to a
`motion.*` token: a preset, a duration role, an easing role, a spring or a delay. A typed number or curve
is a defect, even when it matches today's value, because tomorrow's brand has a different tempo.
Where no token exists, don't invent one: say so in your report, and use the component's own spec
for that one value.
*Grounding:* KB `18-motion-foundations`, Tier 1 (motion tokens) and its failure mode where an agent
invents durations.

**R2. The easing follows the change.** A thing arriving takes `motion.easing-role.enter`, a thing
leaving takes `motion.easing-role.exit`, a change in place takes `motion.easing-role.default`, and a
deliberate hero moment takes `motion.easing-role.emphasized`. An entrance decelerates into place; an
exit accelerates away, so it reads as gone without being watched.
*Grounding:* KB `18-motion-foundations`, easing tokens; the role table `EASING_ROLE_DEFAULTS` in
`packages/engine/theme-motion.ts`.

**R3. Leaving is faster than arriving.** An exit runs shorter than its entrance. Each arriving preset
carries its exit half, `motion.preset.<name>.exit`: by default one step shorter, on the exit role, so
`motion.preset.fade.exit` follows a `fade` entrance. Bind the exit half, not a step and a role. Where
something arrives or leaves without an arriving preset, keep the exit at least one step shorter than the
entrance. A person who dismissed something has already moved on. A change in place, such as an accordion
panel or a tab underline, plays on one preset both ways: nothing arrives or leaves. The reduced twins are
in order, so a reduced exit is never longer than its reduced entrance.
*Grounding:* KB `18-motion-foundations`, Tier 2, "exit faster by default".

**R4. Springs move what a person touches; curves move what the system starts.** A drag release, a
flick to dismiss and a swipe settle on a `motion.spring.*` token, because they continue a hand's
velocity. Anything the system triggers (an open, a load, a state change) takes a preset. Use
`motion.spring.snappy` by default, `motion.spring.gentle` for a large surface, and
`motion.spring.bouncy` only for a deliberately expressive moment. Opacity and color go on
`motion.spring.effects` when a touch drives them, and on a curve otherwise: the other springs
are spatial. `motion.spring.soft` is for a large move that should settle slowly, with no bounce. A preset the brand points at a spring plays for that spring's settle time, so bind its
`.duration` and `.easing` together.
While a finger or pointer is down, the thing being dragged follows it, with no token in between. On
release it goes to a resting place, the next slide or the open or closed sheet, on the spring. How far a
drag or how fast a flick has to go to count, coasting and rubber-banding are product code's own: no token
holds them.
In CSS, which can't run a spring, play `motion.spring-easing.<name>` over `motion.spring-duration.<name>`, with
the same name on both (#3510). A JavaScript animation library runs the spring itself from `motion.spring.*`.
*Grounding:* KB `18-motion-foundations`, decision frameworks (spring or curve) and the spatial and
effects split.

**R5. Animate transform and opacity.** Position, scale and opacity move without reflowing the
page. Animate size or layout only where the size change is the information: the accordion panel
opening, a banner collapsing as it's dismissed, toasts closing ranks. The accordion panel takes the
`expand` preset (its recipe is in `recipes.md`); the others enter on the `fade` preset and leave on
`motion.preset.fade.exit`, like any other change.
*Grounding:* KB `18-motion-foundations`, "May this animate layout?".

**R6. Chrome stays quick.** A state change on a control (hover, press, check, select) takes
`motion.duration.instant` or `motion.duration.fast`. An entrance or exit stays at or under
`motion.duration.moderate`. Keep `motion.duration.slow` and the steps above it for moments that
replace the whole screen. Motion a person sees dozens of times a session gets in the way when it's
slow.
*Grounding:* KB `18-motion-foundations`, duration roles.

**R7. Reduced motion substitutes; it doesn't delete.** Under `prefers-reduced-motion`:
- movement (a slide, a scale, a spring) becomes a fade;
- every duration takes its twin in `motion.duration-reduced.*`, and a preset takes its own
  `.duration-reduced`, a short fade that always shows;
- a spring becomes that short fade too: drop the spring and fade on the preset's `.duration-reduced`;
- a delay drops, so nothing waits to start, except a hold that gives time to read. The exported reduced motion already drops a preset's
  delay and puts a curve in a spring's place;
- a functional loop slows instead of stopping: the spinner turns on `motion.duration-reduced.spin`,
  the progress sweep on `motion.duration-reduced.sweep`;
- a skeleton is the exception: its pulse and its shimmer stop, and the shape stays still. The shape
  carries the meaning, so a still one loses nothing, where a still spinner reads as stuck. The
  content's crossfade, if any, runs on `motion.duration-reduced.fast`.

A fade isn't vestibular motion, and it keeps the cue that something appeared or went. No reduced
duration is zero, so a reduced transition still ends, and code that waits for its end still hears it.
*Grounding:* KB `18-motion-foundations`, the reduce-motion contract; the engine's derived
`durationReduced` ramp and `SPIN_REDUCED_MS` in `packages/engine/theme-motion.ts`; WCAG 2.3.3; for the
skeleton, owner decision OD-S3 A (#4109).

**R8. Loops end.** A decorative animation runs a set number of times and stops. A functional loop
(the spinner, the indeterminate progress bar, the skeleton's pulse) runs on `motion.duration.spin` or
`motion.duration.sweep` and states what stops it: the work it reports finishing, or for a skeleton,
the content arriving. Under reduced motion the skeleton's pulse doesn't run at all (R7). Anything that moves
on its own for more than five seconds beside other content needs a way to pause, stop or hide it.
*Grounding:* KB `18-motion-foundations`, iterations; WCAG 2.2.2.

**R9. A repeated trigger doesn't queue.** When a person toggles, opens or switches again before a
transition finishes, the new change starts from where the element is now, on the same
preset or token. It never waits for the old one to play out, and a stack of repeats never
plays back in sequence.
*Grounding:* KB `18-motion-foundations`, skip on rapid repeat (a practice position).

**R10. Nothing grows from nothing.** A scale entrance starts a little smaller than full size, not
from zero, and fades in on the same `fade` preset. Growing from a point draws the
eye to the growth instead of the content.
*Grounding:* KB `18-motion-foundations`, the pop pattern.

**R11. Siblings stagger on one interval.** Items that arrive together, such as rows of a list,
start `motion.stagger` apart, each on the `fade` preset. Keep the sequence short: stagger the
first few and let the rest arrive together, so a long list doesn't make the last item wait.
*Grounding:* KB `18-motion-foundations`, choreography.

**R12. Under reduced motion, motion a person didn't start stays still.** Parallax, coasting after a
fling, a long scroll to an anchor and a chain of delayed steps are off, or collapse to their end
state, under `prefers-reduced-motion`. Parallax doesn't move. A flick doesn't coast or bounce: what was
flicked lands at once on its nearest resting place, never between two. A dragged sheet still follows the
finger, and takes its resting place at once on release, with no spring (R4's spring is off here). An anchor jump lands at once, and a chained sequence shows its last step on the preset's
`.duration-reduced`. These are the motions most likely to trigger vestibular symptoms, and a fade
can't stand in for them.
*Grounding:* owner decision Q-MP17 A (#2857); KB `18-motion-foundations`, the reduce-motion contract;
WCAG 2.3.3.

**R13. Remove the stack's own motion before you apply a recipe.** A component library can ship motion
of its own: shadcn/ui's Dialog and Switch, for example, animate with their own classes and timings.
Remove it from each component you animate, then bind the recipe's tokens, so each element moves once,
on the brand's timing. Left in place, the stock motion plays beside the recipe or overrides it, and
its timings are the library's, not the brand's (R1). The same goes for a stock reduced-motion rule:
the recipe's reduced form replaces it.
*Grounding:* the #4632 test run, where a stack's stock animations played beside the recipe (#4638);
R1 and R7.

**R14. A length that follows distance is worked out in code, inside the brand's steps.** Where a longer
move should take longer, such as a panel that can travel a little or a lot, compute the time in product
code from the distance. The rate is that code's own. Its floor and its ceiling are two of the brand's
duration steps, usually `motion.duration.fast` and `motion.duration.moderate`, so the result keeps the
brand's pace. The ceiling goes past `moderate` only where the move replaces the whole screen (R6). Under reduced motion don't compute it: the move becomes its preset's short fade, and a long scroll
lands at once (R12).
*Grounding:* owner decision Q-MH9 A (#1756).

## A slide that becomes a fade

Shortening the time isn't enough under reduced motion: a slide still slides. Swap the movement for a fade.
A sheet sliding up, on the `surface` preset:

```css
.sheet {
  transform: translateY(100%);
  visibility: hidden;
  transition-property: transform, visibility;
  transition-duration: var(--<root>-motion-preset-surface-exit-duration);
  transition-timing-function: var(--<root>-motion-preset-surface-exit-easing);
}
.sheet[data-open] {
  transform: none;
  visibility: visible;
  transition-duration: var(--<root>-motion-preset-surface-duration);
  transition-timing-function: var(--<root>-motion-preset-surface-easing);
}
@media (prefers-reduced-motion: reduce) {
  .sheet {
    transform: none;
    opacity: 0;
    transition-property: opacity, visibility;
    transition-duration: var(--<root>-motion-preset-surface-exit-duration-reduced);
  }
  .sheet[data-open] {
    opacity: 1;
    transition-duration: var(--<root>-motion-preset-surface-duration-reduced);
  }
}
```

## Gaps: what to do until a token exists

| Gap | Issue | Until it's filled |
|---|---|---|
| A Figma animation style doesn't carry a color change, a travel or a self-sized slide's distance | #2857 | Hover and press, whose cue is color, are style-guide rows, not styles. So are the tabs underline, the switch thumb and the segmented pill: each travels between two places in the layout, and no token holds that distance. A delay binds the preset's variable; a file without that variable gets the value, and a non-zero one is named as a miss. The style guide's row for each style names what it leaves out. Read those values from the `.ai.json` sidecar, or from the component's docs. |
| Breakpoint-specific timing | #2857, Q-MS9 | One timing at every width; a brand's per-mode overrides follow color modes, not breakpoints. |

Report a gap you hit; don't fill it with a number.
