## (2026-12-24) — Motion's curve name field says it's wrong, and the timeline's names are full-size targets (#6335, #6334)

**What changed.** On Theme › Motion, a curve name the engine refuses marks its field invalid and ties it to the message below, until a name is
taken. The names on the stage's timeline are 24px targets, up from 18px, and each row sits 0.2px further from the next than before.

**Why / what a diff cannot show.** The message was announced once as it appeared, but going back to the field gave no hint of what was wrong.
The timeline's rows sat 23.8px apart, just under what the target size rule accepts for a small button, so neither its size nor
its spacing passed. The button grows into the gap between the rows, with a negative margin, so the rows barely spread.

**Not here.** The message still opens with an engine path. Its words are the owner's (#5484, Q-AX3).
