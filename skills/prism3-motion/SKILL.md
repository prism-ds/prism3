---
name: prism3-motion
description: >-
  Decide how things move in a Prism3 product — what animates and what doesn't,
  which motion preset, duration, easing role or spring each change uses, how
  exits differ from entrances, and what reduced motion substitutes. Every rule
  binds to the brand's emitted motion tokens, never to a number, because the
  numbers move with the brand's tempo. Ten recipes cover dialog, accordion,
  tabs, toast and banner, the spinner's delayed show, progress, badge, the
  selection controls, the switch and segmented control, and focus; every other component follows the rules
  directly.
when_to_use: >-
  When adding a transition, an animation, a spring or a reduced-motion rule to UI
  built on a Prism3 token system, or when writing the `motion` field of a component
  definition. Read it with `prism3-build-ui`, which covers every other token family.
---

# prism3-motion — moving things with Prism3's motion tokens

You're animating UI that sits on a generated Prism3 token system. The brand's motion lives in its
`motion.*` tokens: twelve presets (`motion.preset.<name>`), the patterns that name them, and under them a duration ramp, easing roles,
curves, springs, delays, a distance and a stagger interval. **The values behind those names change per
brand**: the brand's tempo (`motionPersonality.tempo`) scales the duration ramp, all but the two loop
periods, and a brand can re-point any preset at another step, role, curve or spring. So a number you
type is right for one brand at most, and wrong for the next one the same code runs on. Name the token
and the brand supplies the value.

> **The one-line contract:** every timing is a `motion.*` token, every change has a reason to move,
> and reduced motion swaps movement for a fade instead of deleting the transition.

The rules ground in the practice knowledge base (KB `18-motion-foundations` and
`21-motion-spec-and-handoff`) and in decisions the engine already encodes. Each rule names its
grounding, so you can check the reason, not only the rule.

## What to read, and when

This file turns plain words into a preset, and holds the last checks. The rest is in reference files beside it. Read
the one marked **every change**, and each other one when its row is your task. Don't work from memory of a file you
haven't opened.

| Your task | Read |
|---|---|
| **Every change**, before you bind a timing | [`rules.md`](rules.md): R1 to R14, and what to do where no token exists |
| No row in the table below fits, or a component has a pattern | [`tokens.md`](tokens.md): each token family, and the patterns the sidecar lists |
| A dialog, accordion, tabs, toast, banner, spinner, progress, badge, checkbox, radio, switch, segmented control or focus ring | [`recipes.md`](recipes.md): what moves, on which token, and its reduced form |
| Several things move because of one change | [`choreography.md`](choreography.md): C1 to C6 |

A rule number (R1 to R14) is a rule in `rules.md`. Over MCP, each file is at `skill://prism3-motion/<file>`.

## From plain words to a preset

People describe motion loosely. Find the row that matches what they said and bind its token; don't ask
for a number or translate one. When someone does name a number, bind the preset that does the job
anyway: the brand's value may differ from the number asked for, and that's the point (R1).

| Someone says | Bind | Why |
|---|---|---|
| "fade it in", "make it appear softly" | `motion.preset.fade` (pattern `fade/in`); it leaves on `motion.preset.fade.exit` | An opacity change, arriving. |
| "the little pop when a popover or menu opens", "the bouncy thing" | `motion.preset.pop` (patterns `popover/open`, `tooltip/show`) | A small surface arriving quickly (R10); a popover also grows from a little under full size, a tooltip only fades. Keep a spring like `motion.spring.bouncy` for a release a person drives (R4). |
| "slide the dialog in", "bring up the sheet", "open the drawer" | `motion.preset.surface` (the `dialog/*` patterns) | A large surface arriving over the page. |
| "open the section smoothly", "grow the height" | `motion.preset.expand` (patterns `accordion/expand`, `accordion/collapse`) | A height change in place, the R5 exception. |
| "slide the underline across", "move the thumb over" | `motion.preset.move` (patterns `tabs/select`, `switch/toggle`, `segmented/select`) | A change of position within the layout. |
| "swap one panel for the other", "dissolve between them" | `motion.preset.crossfade` | One thing replaced by another in the same place. |
| "the color change on hover" | `motion.preset.state` (pattern `hover`) | A small state change on a control (R6). |
| "feedback when I check it" | the Selection controls recipe: `motion.duration.fast`, `motion.easing-role.default` | A checkbox or radio changing state (R6). |
| "the button squishes when I press it" | `motion.preset.press` (pattern `pressed`); it lets go on `motion.preset.state` (pattern `pressed/release`) | A control pressed down. |
| "content comes into view" | `motion.preset.reveal` (pattern `reveal`) | Content arriving as it's shown. |
| "draw the line on" | `motion.preset.draw` (pattern `draw/in`); it leaves on `motion.preset.draw.exit` (`draw/out`) | A line or stroke drawn in place, leaving by its other end. |
| "go to the next slide" | `motion.preset.step` (pattern `step`) | A carousel advancing one item. |
| "it lands", "it settles into place" | `motion.preset.settle` (pattern `settle`) | A moved thing coming to rest. |
| "the items cascade in one after another" | `motion.stagger`, each item on `motion.preset.fade` | Siblings in reading order (R11), with a cap (`choreography.md`). |
| "wait a moment before the tooltip shows" | `motion.delay.show` | The wait before a tooltip or a busy indicator, so a quick result shows nothing. |
| "let me fling it and have it spring back" | `motion.spring.snappy` | Motion a person's hand starts (R4). |

If nothing in the table matches, read the preset descriptions in the `.ai.json` sidecar. If still
nothing fits, say so in your report (R1).

## Before you finish

1. Every duration, delay, curve and spring in your change is a `motion.*` name, a preset's where one
   fits. No unit, no curve function, no spring constant typed in.
2. Each moving thing has an easing role that matches its change: `enter`, `exit`, `default` or
   `emphasized`.
3. Each exit is shorter than its entrance, and so is its reduced twin: an arriving preset's exit binds
   its `.exit` half. A change in place plays one preset both ways (R3).
4. Only transform and opacity animate, except the declared layout cases (R5).
5. Under reduced motion, every movement became a fade on a `motion.duration-reduced.*` twin or a
   preset's `.duration-reduced`, every functional loop still runs, slower, except a skeleton's
   pulse, which stops (R7), and parallax, coasting, anchor scrolls and chained delays are off or at
   their end state (R12).
6. The focus ring has no transition.
7. The stack's own motion is gone from every component you animated, so only the recipe's tokens
   time what moves (R13).

This skill is gated by `packages/engine/lint-motion-literals.ts`: it fails when the skill types a
duration, a curve or a spring constant, and when a `motion.*` name here doesn't resolve in the
emitted tokens.
