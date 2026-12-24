## (2026-12-24) — The file review's rows and the Tokens tables have names (#6336, #6337)

**What changed.** In Start's file review each row is a group named by its heading, and its button reads "Confirm, Density" to a screen
reader. Each table on Tokens is named by the title above it. Nothing is drawn differently.

**Why / what a diff cannot show.** Both were clear to look at and not to hear: the heading sat beside the thing it named with
nothing tying them together. The button's name takes the form the row's own color field already uses ("Enter a color, Primary brand
color"), so it still starts with the word shown on it, which voice control needs.
