## (2026-12-31) — A text type's weights say what they make (#5484)

"Weights it ships" was a row of five chips and one total. It is now "Weights <type> comes in": a
sentence saying what a tick does, the ticks and sizes behind the total, and a line per weight with a
sample in that type's font, the number the name stands for, how many styles it makes, and, when it
can't be changed, why. The reason was a tooltip before.

- **The number on a line is the mode in view's**, since a mode or added brand can set its own; the ticks apply
  everywhere. The sample is italic where the type's styles are.
- **The control is still the chip** (#4807: a check keeps no room for an empty box). The drawing shows
  boxes; that is a question on the PR.
- **The count is per weight from the built theme**, not ticks times sizes, because italic and link
  styles add to it.
- **The sample draws as the weight pickers' do**: a face that lacks the number draws its nearest, with
  synthesis off.
