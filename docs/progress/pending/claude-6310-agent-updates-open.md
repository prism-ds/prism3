## (2027-01-01) — Updates opens for an agent a person began from Start, and names the agent's brand (#6310)

**What changed.** In the plugin, for a person who took the message from Start's agent card, Updates opens at the agent's
first write (set up, theme or components; not its questions or its list) and stays open into Theme (Q-AG3 B). It opens
once: folded away, it stays folded. The Theme row names the brand with its color, "{name}, from your agent", while the
agent's brand is on screen unedited (Q-AG7 A, DRAFT words).

**Not built.** The agent's requests shown as one run, with every planned row, the count and Stop over the plan. #6310
holds the sizing and the recommendation. Not run in Figma.

Review fix: while somebody is typing, Updates waits and opens when they leave the field (the question is on the PR). It no
longer opens for a later agent once the link has gone off, after a brand was picked by hand and taken off Start, or a
second time from **Copy the setup message**. A person's own brand sent back after a color change names no agent, and one
opened with **Open it** does.

Delta fix: a press that leaves a field does its own job before Updates looks again (mouse, tap and keyboard), and a brand
of your own held on a card names no agent when opened.

Merged #7216 into the Theme row (both its badge and the agent line). A second press within the wait is waited for too, a
drawer opened by hand meanwhile is left alone, and the person's own press to turn the link off is remembered however long
the host takes.
