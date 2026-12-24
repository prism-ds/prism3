## (2026-12-23) — Studio lists the brands in this file, and adds or removes one whole (#4472, Q-AM1 A)

**What changed.** Brand › Modes' custom modes list is "Brands in this file": the main brand, then one row per added brand with
its name and Remove. Add a brand copies the main brand's Light; "Start from" is gone. Remove asks, and Undo remove puts the brand
back. Update file's Theme row names the brands it adds or stops writing. The rules are docs/47 §4.10.

**Why / what a diff cannot show.** A copy has to bring its own colors. Palettes edits one primary, the file's, so a copy that
shared it could only be recolored by recoloring the main brand. Its dark is stored with the values the engine would generate,
because a generated dark is read-only.

What the Theme row says about frames was measured in the plugin's file model, not assumed. Removing the last added brand moves its
frames to the main brand, since every row stops reading `brand`. Removing one of several leaves its mode with its values, so its
frames keep their colors and fonts, and lose only the rows no other brand made differ. Clean up then keeps the mode while a layer
pins it, but offered the colors behind it, which this change makes reachable from a button: `keepUsedByKeptModes` holds them.

`addCustomMode`, `renameCustomMode` and `removeCustomMode` are gone. An older custom mode still opens, gets a row, and keeps its
read-only dark.

The brand a removal took is stored through the saver from #6055 (`saving.ts`), beside the brand it was taken from. A tab that has
stopped saving leaves the other tab's copy alone, and writes its own once its brand is written.

This put the web page 2.5 KB over its ceiling, so the trim the owner's rule asks for (Q5565.3 A) is here too. The page carried all of
the Updates drawer's words, because two shared modules read a few of them at load: 7.0 KB gzip. `test-prod-bundle.ts` holds them out.
