## (2027-01-01) — Pressing a part of the sample opens its setting (#5484)

On Color's and Type's samples, every part is a button that opens the one setting it shows (Q-CT9 A): the page that holds it,
its closed group, and its row, outlined and with focus on its control. The step picker stays its own press. In two panes the
sample stays beside it with the pressed part outlined. Where one pane shows, **Back to the sample** stays at the top of the
settings and goes back to the page, the place and the part.

- **There is no second list of settings.** A part names a token or a control (`data-opens`, `preview/press.ts`), and the frame
  finds it on the page as drawn (`shell/open-setting.ts`): by `data-role`, which every row already has, opening its group with
  the group's own button. `5484-press` types what each of the 69 parts opens and presses them all on both hosts, and holds each
  control to `color-type-settings.mjs`.
- **One Tab stop.** The sample is a toolbar: arrow keys, Home and End move between its parts. No part holds another, so a
  card's label stands for the card, and the scrim and its dialog are now side by side in the page.
- **A value the engine sets, or one held in a mode made from another,** has no control to land on: its row is shown.
- **Trap: a hidden pane takes its width class a frame after it is shown,** and its rows grow by hundreds of pixels, so a row
  centered at the press is off screen by the next frame. It is centered again after that frame (`showHit`).
- **Trap: a page redraws its rows whole,** on an edit, a mode change, or a font check answering, which only happens on a machine
  without the brand's font. The marks are put back after each redraw, until another setting has focus.
- **Found in review:** a press lands on a control that sets the value, never on one that removes, resets or adds (an added glass
  fill has Remove first in its row, and a second Enter deleted it). A held key's repeats are dropped until it comes up. In a mode
  whose settings are held, they are held before focus is placed. A press closes a search, which hid the setting. Type's token
  names are in the sample's arrow order, and each type line is named by its style.
