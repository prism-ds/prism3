## (2026-12-23) — Studio lists the brands in this file, and adds or removes one whole (#4472, Q-AM1 A)

**What changed.** Brand › Modes' custom modes list is "Brands in this file": the main brand, then one row per added brand with
its name and Remove. Add a brand copies the main brand's Light; "Start from" is gone. Remove asks, and Undo remove puts the brand
back. Update file's Theme row names the brands it adds or stops writing. The rules are docs/47 §4.12.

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

A rename is followed in Figma, by #5828's rule. That rule matched a custom mode by its own name, and a recorded brand's Figma mode
has the brand's name instead, which its Light and Dark share. So the panel's record is kept by brand now, and an older custom mode,
a brand named after itself, reads the same. Undo remove puts the record back with the brand.

A gradient set aside while the Gradients switch is off (#6058) isn't in the brand, so the palette tables don't see it. A renamed
brand's colors are followed there too, and a color one of those gradients uses stays when its brand is removed.

A rename moves the brand's colors through names nobody has. One at a time isn't safe, longest first included: with `blue` and
`light-blue`, renaming Brand 2 to Brand 2 Light makes `brand-2-blue` into `brand-2-light-blue`, which the brand still had, and the
two became one color. The review of 2026-12-25 found it. The gradients set aside move in one step (`moveColors`).

Reset had the same trap. It gave each stop of a gradient set aside the newest name its color had had that the saved brand holds,
and after such a rename that name is another color's. The review of 2026-12-26 found it. Two single color renames could meet it
before this change too. A name can't say which color it was, so the store now keeps what each color was called at the last save, as
#5828 does for modes, and Reset reads that. Choosing the whole list by the names the brand had then was considered: it can't tell
two colors that swapped names, or a gradient made after the save and set aside after the rename.
