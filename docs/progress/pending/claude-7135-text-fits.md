## (2027-01-02) — The Variants sheet says how much text fits (#7135, step 4)

**What changed.** A component's Variants sheet has How much text fits: each of its texts in each size, holding as much of one sample sentence as goes on a line,
with about how many characters that is. Under it, a row for each text with what the definition says (`contentModel`, #822). With Arabic on, the right-to-left section ends with the same in Arabic.

- **Measured, with no test resizing.** The room is read off the layers (`roomFor`, `text-fit.ts`): the width less padding, gaps, borders and the layers that show beside the text,
  up to its maximum width. Then Figma sets the sentence in the text's own font, on a spare layer, and says how wide it came out. Held against a browser's layout for eleven components, the room was
  the same in every variant.
- **The sheet goes out of date by itself.** The room and the type are part of what a sheet shows, so new padding or another font makes it due.
- **Which texts.** One that holds words, as its own sample does. A percentage or a password's dots say nothing about a sentence. A field's value speaks for its placeholder, which stands in the same place.
  A text that belongs to a part inside (Toast's) has its row and no measurement.
- **How wide.** 320 for a component that follows its words, or the widest its text lets it get (Tooltip, 240), and its own width for one that has one, a Dialog at 560 say. The line says which.
- **Trap: a layer made for the length of a draw is left on the page when the plugin is closed.** The draw waits about a hundred times. So the spare layer is made, read and removed in one stretch with no wait in it, and a test looks at the page at every wait.
- **The sample sentence is no edit, and any other words are one.** What Prism3 wrote is kept on the example (`setSays`), so the component's own word typed back counts as somebody's too.
- **Trap: a field that shows no value still has the property for it.** On a right-to-left example it said the English default, which read as an edit as soon as the component's words changed. The offline set had no text
  properties, so no test had seen it. It has them now (`plan-set.ts`), and `unseen` passes over a text with no layer on the copy.
- **Trap: a font can set tighter as it gets bigger** (Inter does). The picture tool first measured at 100 px and scaled down, and one title wrapped. It measures at the real size.
- **The Arabic numbers depend on the sample's letters.** Another Arabic sentence got 8 to 20% more on the same line (the review's measurement), so whoever checks the sample should know it sets the number.
- **Not measured:** how long it takes in real Figma.
