## (2026-12-23) — Start's file review is two cards, with a row for each pick and its buttons always in view (Q5484.2 A, #5484)

**What changed.** The review of a scanned file was a card for each pick, with its buttons at the end of a 1,900px page. It is
now two cards: what the scan found, and one list with a row for each pick. The chosen option is ticked as well as outlined,
and **Accept all** and **Use these** sit in a bar at the foot of the window. What stops the draft, and the question about
replacing a brand, open in that bar, above the button that was pressed.

**What a diff cannot show.** No word changed. One earlier decision did, as the approved drawing has
it: the action palette's three choices are a color square and a name, not the draft's own buttons (Q-SR8 A). The rest hold: weak picks still need confirming, every
candidate is still listed and read-only, and the preview stays pinned. A pick's value is no longer repeated beside its name,
because the marked option says it; so a color picked from the rest of the file, or typed, joins the row as the marked option.
The page scrolls inside its area only while a review is open, which is what keeps the bar from covering a focused control.
In a narrow window the three quieter buttons end the list, as the drawing has it, and move into the bar when it widens.

**For the next lane.** "What the scan found" keeps its grays, set in one block in `chrome.css`; a design round is choosing the
colors.
