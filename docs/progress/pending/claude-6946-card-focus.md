## (2027-01-01) — A message card keeps focus and its Details when its words change or a worse message arrives (#6946)

**What changed.** A card drawn again for new words keeps Details as the person had it, with focus on the same control, or on
the card's first button where that control is gone. A message that would put the focused card behind "1 more" opens the
stack instead. **Why / what a diff cannot show.** Focus was looked for by hook on the *incoming* message's card, so a worse
message whose buttons shared a hook would have taken focus onto the other card. The summary has no hook, so it is matched by
tag. A `details` set open as it is built fires `toggle` later, which scrolled the stack to it; `data-kept` skips that once.
Review of #7221: the opened stack shuts when the card it was opened for goes; focus is never sent to another card's button,
where Enter would press it (to "1 more", else back out); a control that goes leaves focus on its card's closing button; a
dismissed card comes back with Details closed. In a small window this means a card dismissed from an opened stack can leave
the next one folded to its line.
