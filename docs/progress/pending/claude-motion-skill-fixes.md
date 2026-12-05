## (2026-12-05) — prism3-motion: the skeleton's reduced-motion exception, stock motion off first, the Figma gap row

Three motion wrap-up fixes, all in `skills/prism3-motion/SKILL.md`. The new and changed wording was approved by the owner on 2026-12-04, with the review's corrected Gaps row (a delay and a
slide's edge are carried since #4758, #4820 and #4842).

- **#4328.** R7 slowed every functional loop under reduced motion, and the skill says a component without a recipe
  follows the rules directly, so an agent building a skeleton slowed its pulse. Owner decision OD-S3 A (#4109) stops it.
  R7 gains a bullet naming the skeleton as the exception, R8 counts the skeleton's pulse among the functional loops (and
  says what stops it: the content arriving), and the closing checklist's reduced-motion line carries the exception. The
  Skeleton def's `notes.contested` entry that recorded the gap moved to `notes.evolution`, not deleted: the schema's
  #1700 rule is that a settled item moves there, and the "why" is still worth keeping. That regenerates
  `schema/component-maintainer.json` only, so a `minor` change note.
- **#4638.** New rule R13: remove the stack's own motion (shadcn/ui's Dialog and Switch, in the #4632 run) before applying
  a recipe, so each element moves once, on the brand's timing. Plus a checklist line.
- **The Gaps row.** "No Figma style per pattern" was stale: #4608 shipped the animation styles. The row now names what a
  style still doesn't carry (a color change, a non-zero delay, a slide's edge, a self-sized slide's height), all still
  open on #2857.

### Gates

- `lint-skills.ts`: four owner-rule arms (R7's skeleton bullet, R8's pulse, R13, the R13 checklist line).
- `lint-motion-literals.ts`: half 6, LOOP EXCEPTIONS. `STOPPED_LOOPS` (typed in the gate, from OD-S3 A) lists `skeleton`;
  its `motion.reduceMotion` must say the loop stops and name no slowed loop period, and R7 must name it in a bullet that
  says it stops. The two sides are authored apart (the skill and the def), and the list is neither's.
- Mutations, each failing by name, are in the PR body.

### Trap

- R7's bullets are split on a line starting `- `. A rewrap that moves the skeleton bullet's text into the spinner bullet
  would fail half 6, by design.
