## (2026-12-09) — lint-guide-claims COUNT reads a component-set count in any wording (#5201)

**What was wrong.** #4517 made the guides' component-set count a regen step: `emit-guide-counts.ts` rewrites every
"<n> component sets" a guide states. The gate's COUNT arm found counts with the same phrase, so the two shared one
blind spot. A count worded another way ("73 Figma component sets") was invisible to both: the writer never corrected
it, and the gate never read it. The fix review of #5182 planted exactly that in `features.md`, and nothing failed.
That's docs/34 shape 9 (a detector anchored on one wording), arriving through shape 2 (the gate and its subject
matching with the same expression).

**The fix, in the gate only.** The writer keeps its one phrase. COUNT's detector is now wider:
- **What it reads:** a number within four words before "component set(s)", "component definition(s)",
  "component def(s)" or "set(s) of components", or right after one of them ("component sets: 73").
- **What fails:** a count read this way fails by name unless it is the writer's exact "<n> component sets", whatever
  its number, because regen would leave any other wording stale. A floor or an approximation ("more than", "about",
  "70+") fails too, as the owner decided for #4517.
- **The scope is represented:** every public guide `git ls-files` lists must have been read by the arm, so a guide the
  folder walk missed can't hide a count.
- **Kept apart on purpose:** the gate's header says why its detector must not be routed through the writer's regex.

**Its limit, stated in the gate:** digits only. "Builds one component set" is a usage, not a count of the engine's
sets, and no word list separates the two, so spelled-out numbers aren't read. It also reads one line at a time, so a count
wrapped across a line break isn't read. A `#`-prefixed number ("#4517 component sets") is an issue reference and is
skipped.

**Review fixes.** A `~` approximation passed: the hedge regex's `\b` sat outside the group, so `~` after a space never
matched. `~` now sits outside the `\b`, with a SELF-CHECK fixture (`~74 component sets`) that fails by name against the
old regex.

**Checked.** The SELF-CHECK plants every wording the issue names, plus a floor, an approximation, the right count and
a usage. The guides pass with one count read (`build-components.md:6`, the writer's own phrase). The mutation the
issue asked for, "73 Figma component sets" appended to `features.md`, fails by name.
