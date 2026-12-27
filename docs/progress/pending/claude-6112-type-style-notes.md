## (2026-12-24) — A second brand's notes name its own font, curve and height where only those differ (#6112)

**What was wrong.** #6026 gave a mode's tokens their own notes where the mode moves the value. Three kinds of note name
something else the mode moves. A title set in Georgia said "Inter", because only the font token it points at differs. A
preset said "the enter role (decelerate)" where the brand's enter role is expressive. `size.md.min-height` said "max(44, 44)"
where that brand's medium height is 36.

**What changed.** In the overlay files and the token CSS, each now has an entry for that mode with the same value and its own
note. Adding Aurora to Prism3 corrects 60 type style notes, and adding Harbor 48. No value moves.

**Where, and the trap.** The first two are written by the overlay projection (`notesInMode`), not the token tree. A type style
in the tree must not change for a mode's font (#415), and writing the entry there failed that test. It also keeps the code out
of the plugin's main file.

**What is left.** A Figma variable has one note for every mode, so `radius/md` still says "8px" for both brands. What it
should say is the owner's (Q6112.1).
