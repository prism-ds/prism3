## (2026-12-17) — Studio: the text color tables' pill-wrap rule is kept, with an arm behind it (#5296)

### What changed

- `.sg-tc.sg-t .tpill` (`apps/studio/src/styles.css`, from #5294) stays, and its comment now says why. #5296 asked for an arm that fails without the rule, or for the rule to go if nothing needs it.
- **What was measured (Chromium, the suite's only browser).** With the rule dropped, the text color tables are pixel-identical at 380 and at 1280. Their geometry is identical too in both hosts, at the normal letter-spacing and at .12em: the same 13 pills wrap, none is cut, and the grid columns are the same. That's why #5296 found that `test:chrome` §4186 still passed without it.
- **Why it's still needed.** The pills carry a `<wbr>` after each dot. Chromium breaks at a `<wbr>` even under `white-space: nowrap`, which `preview/sections/kit.ts` documents as the reason `<wbr>` was kept out of the shared pill. In other engines a `nowrap` line keeps its `<wbr>` inert, so without this rule the Token pills would elide from the left instead of wrapping. Studio's web host is used in Safari too (#4223 fixed a Safari-only gap). This wasn't rendered in Safari or Firefox here, because only Chromium is installed. It rests on that documented Chromium behavior, and on the arm below holding the CSS every engine reads.

### How it is held

- `test:chrome` section `4186`, a new arm on every place with a text color table (Brand and Color › Fills), in both hosts and themes, at 380 and 1280: `#5296 every Token pill in a text color table computes white-space, overflow, direction and word-break of normal visible ltr normal, so it wraps at its dots in every engine, not only through Chromium's <wbr>`. It reads each pill's computed values for all four of the rule's declarations against the values typed in the test. Dropping the rule fails all 16 by name (each pill computes `nowrap`).
- **The arm can't go quiet.** On Brand and Color › Fills a second assertion requires the pills to be found (`#5296 the Token pills of a text color table are found …`). Renaming the Token cell's `sg-t` class (`text-color.ts:39`) takes the rule and the arm's selector away together; that assertion now fails by name, where the first alone passed with no pills. On the other four places the guard stays, since they have no such table.

### Traps for whoever re-verifies

- A screenshot or geometry diff in Chromium can't show this rule's effect. Read the computed style, or check in another engine.
