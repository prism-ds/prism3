## (2026-12-24) — Docs: a table added in one panel stays when an out-of-date panel adds another (#5948)

**What changed.** An add in Docs › Style guides is laid over the file's own queue and chosen list. If one panel adds a table and another, opened earlier, adds a second, both are chosen and Update file draws both.

**How.** An add sends its choice, queue and list whole, and beside them the queue and list the panel last knew (`guidesOver`). The main thread takes off only what the add took off those (`addedOver`, `doc-settings.ts`), so a second add in one panel still narrows the queue. The issue suggested sending the tables shown unticked. That drops the other panel's table again, since it shows unticked in a panel that never heard of it.

**One press later.** Without more, the same table was lost on the next add: the panel still showed it unticked. So the file's record ticks it, and the panel ticks it when the answer arrives.

**None and All set in another panel.** An add over None starts the list with the tables added, as an add from None does. An add over All leaves the file on All. Before, a panel that knew Chosen left the file on None, with a queue nothing drew.

**Not covered.** A record from before the choice has no list to lay an add over, so the add's own is kept whole, as before. Not tried with two live panels in Figma.
