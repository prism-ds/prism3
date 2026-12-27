## (2026-12-24) — The plugin window resizes by key and by press (#6333)

**What changed.** Owner decision Q-AX2 A, 2026-12-24. The grip in the panel's corner is a button in the tab order. Each arrow key moves the
corner 40px, a press steps through small, medium and large, and dragging works as before. It looks the same, with a focus ring when a key reaches it.
The new size is announced. DRAFT for the owner: the three sizes (380 × 640, 820 × 720, 1280 × 900), the name, the tooltip and the announced words.

**Why / what a diff cannot show.** The size pressed for is remembered, not worked out from the window, because Figma stops the window at the screen's edge:
on a small screen "the next size wider than this one" is always large, and the press would never come round to small. A key's size is kept as the
key lifts, so holding one is a single write to storage, as a drag is. A press that moves under 4px is a press: it used to set the size to wherever the pointer sat.
