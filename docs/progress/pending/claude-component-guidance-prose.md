## (2026-12-22) — The component guidance gives reasons in a designer's words (#4204, the definition rows)

**What changed.** The component definition rows of #4204 are built with the owner's 2026-12-22 wording, and the sizing sentence of Q438 A moves to the Figma description only. Every changed line is in the PR body, old next to new.

**Where the sizing sentence lives now.** `componentDescription` (`figma-description.ts`) adds it after the summary, for a host whose items follow its size. The definitions' summaries, the pages and `components.ai.json` no longer carry it, so the summary cap is one number for every definition again. The Figma text of those sets is unchanged. ARM F of `lint-component-docs.ts` holds both directions: a host without it in Figma fails, and any definition, page or JSON entry with it fails.

**Rows already fixed on `main`.** B1 and B3 (#4363). C4, the button lines, which sit under "Building it in code" now. The Spinner summary, reworded with the owner's approval on 2026-11-18. The play overlay line, whose component is Image now.

**Where a draft was no longer true.** "Every focusable component nests this ring" is false since a field draws its own focus edge, so it reads "Focusable components nest this ring." "This frame is the empty state only" is false of Image, which also holds the photo.

**The checks.** Two arms in `lint-component-docs.ts`. READER WORD reads the JSON and the page prose against a list typed in the gate. DON'T WITH NO REASON reads the shape of each don't: something has to follow the rule. It cannot judge whether the reason is a good one. 45 other definitions still hold 88 bare don'ts, so each has a ceiling that only goes down; #4204 named seven components, and those are at none.

**False reasons (review of this PR).** Toast's limit of one action was put down to its short time on screen, but a toast with an action has no timer. Focus ring's `whenToUse` still said every focusable component nests it, which the fields don't. `test.ts` holds both against the component's own facts.

**Trap.** A code-only note's text is part of the plan `lint-component-surface.ts` hashes, and Update file compares the same plan. Rewording one makes the set due with nothing for a designer to see, so the notes on Radio.Group, Divider and Tooltip keep `main`'s words.
