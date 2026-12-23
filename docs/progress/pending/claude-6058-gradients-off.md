## (2026-12-23) — Turning Gradients off asks first, and turning it on brings them back (#6058)

**What changed.** The Gradients switch asks before it takes a brand's own gradients out, and lists them, as turning a mode off does. Turning it on again in the same session puts them back as they were. The engine's default gradient is not the person's own, so it goes without a question.

**Why / what a diff cannot show.** The question was in the concept pages (`confirmGradientsOff`) and was left out of the build with no decision found. The list is kept per load, keyed by the brand's provenance object, so another brand never gets them. That needed Undo load to keep that object: it used to hand back a copy when the brand was the one Studio opened on (#4215), so the boot marker now moves to the copy instead. Removing gradients one by one leaves nothing to bring back.
