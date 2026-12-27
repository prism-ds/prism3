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

Reset had the same trap: it found the color of a gradient set aside by its name, and three reviews each found one more order of
rename, remove, save and Reset where that name was another color's. So the rule changed, not one more order. Each brand color has
an identity for the session, a symbol a rename keeps and no other color is given (`colorsNow`, `store.ts`), and a set-aside stop
holds that, not a name. At a save the record keeps each color's name and value, and Reset puts a stop back only where the brand it
reads has both. Any other stop goes to primary, and the strip says so (`reset-gradients`, DRAFT words).

Two rules were weighed. An identity stored in the brand is the only one that could follow another window's rename, but it adds a
field to every brand and its file. Name and value alone can't follow this window's own renames. The identity here never leaves the
session, and the name and value check covers what the session can't see. That check is why there is no next order: a stop is only
ever put on a color that looks as its own did. The cost is that another window's rename or recolor sends a stop to primary, said.

`test-reset-orders.ts` generates the orders, with a second window and an update that finishes, stops or is still out, against a
model that numbers its colors. While only this window writes the file it asks for the right color, so always falling back fails too.
A removed brand left in the record isn't caught there, since the value check hides it; `test-file-brands` section 8 catches that.

A brand's page can be on a color of its own that no mode swaps (#5976): Harbor added is on `harbor-sand`. The swaps were all this
read, so Remove left that color behind, Rename kept its old name, and the next brand added copied it as the main brand's.
`colorsOf` now reads the mode's `surfaces` too, by the name rule `addBrandAsModes` uses. A color the page was moved off before
the removal is named by nothing, so it stays in the file, as the engine's rule has it. An older custom mode has no brand record,
so it owns no color: matched by name alone, one called `warm` took the main brand's `warm-sand`. One overlap stays, a limit: a
recorded brand whose page was moved onto a main brand color that starts with its name counts that color as its own. The file
holds the same record either way, so no rule that reads it can tell the two apart; telling them apart needs a new stored field. Chrome section `4472-meet` holds the
removal beside page palettes, the changed marks and right-to-left sets, and a brand added while Updates runs.

The live check saw a removed brand's mode, `brand-b-2`, gone after a second update. The plugin has one `removeMode` call, in Clean
up, behind a tick and a confirm, and the same order of updates run through `main.ts` keeps the mode, its id and its colors. So
nothing here or on `main` removes it, and what did is not known: Figma itself wasn't tested. `test-prune-main.ts` now holds that
order, a frame on a page nobody opened, and a published library. A Clean up saves a version named "Saved before Prism3 removed
stale items" first, so the file's version history says whether one ran.

The live check also saw Theme say "Adds Brand 3 Light. Stops writing Brand 3." after both were written. The Queue was holding the
count from before the run, which is #6713, and #6719 takes the new one. One part was this change's own: while that count is out,
the row says nothing of whether Theme differs, but still named brands from the old one. It names none now until the count lands.
