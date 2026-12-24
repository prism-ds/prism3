## (2026-12-24) — Motion's names and the last button set answer a press as they should, and leftovers go (#6423, #6422, #4275, #4036, #1959)

**Motion's timeline (#6423).** Where the timeline stacks, each lane started 3px into the name's 24px button, and the bar took the press there.
The name now sits above the bar (`z-index`, `styles.css`). Nothing moves.

**What a diff cannot show.** The overlap follows the pane's width, not the window's. At 760 the preview has the window to itself
and doesn't stack; at 830 it stands beside the settings and does. So the check runs at 1280, 830, 760 and 380. The names touch
each other, so one that starts between two pixels gives up to one of them to the next name; the check allows that and nothing else.

**The last button set (#6422).** Removed by keyboard with Add button set's form open, focus went to the form's own button, so a
second Enter added a set. It goes to the form's color menu now. `keepFocus` takes the first menu or button in the Add box, and with
the form closed that is still its one button.

**Leftovers (#4275, #4036, #1959).** Nine of the 13 unused exports #4275 lists are deleted, six in the plugin and three in Studio. The bundler already
left them out, so no built file changes. The style check in `test-prune.ts` reads every brand folder under `out/figma/`, prism3's
too. The deploy check covers a branch with history and no deployment, and a push of the deployed commit itself.

**What is left of #4275's list.** `scanFigma` stays: it is never called, but it makes the compiler prove that the real `figma` fits
the scan. `naturalCompare` stays while `style-guide.ts` is being rewritten (#4488). `specPanelStale` and `ContrastModel` are used now.

**The deploy check.** Skipping the deployed commit is what `vercel-ignore.sh` does today, so the test records it. If Vercel
runs that script on a dashboard Redeploy, the redeploy would be skipped; nobody has confirmed whether it does.
