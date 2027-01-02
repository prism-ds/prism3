## (2027-01-02) — The Variants sheet says how much text fits (#7135, step 4)

**What changed.** A component's Variants sheet has How much text fits. Where the words set the component's width, its main text holds as much of one sample sentence as goes on a line, in
each size, with about how many characters that is. Every component has a row for each text with what the definition says (`contentModel`, #822).

- **Only where the words set the width** (owner, 2027-01-02). A count says little on a component made to fill its space. The rule is the layout's (`contained`, `text-fit.ts`): the nearest box with room on
  both sides of the words hugs them. Hugging alone doesn't tell: Checkbox row and Link hug in Figma too, with no edge of their own. It picks Button, Toggle button, Tag, Badge, Tooltip, Tabs and Segmented control.
  Page nav would be the eighth, but it has one variant, and so no Variants sheet.
- **The main text only** (Q1 B), the first that holds words. Tabs has none of its own, so its tabs are measured, each with an equal share of the row.
- **How wide.** 320, a small phone's width, or the widest the component gets (Tooltip, 240). The line says which, and why.
- **Measured, with no test resizing.** The room is read off the layers (`roomFor`): the width less padding, gaps, borders and what shows beside the text, up to its maximum width. Then Figma sets the sentence in the text's own
  font, on a spare layer, and says how wide it came out. Held against a browser's layout for eleven components, the room was the same in every variant.
- **The sheet goes out of date by itself.** The room and the type are part of what a sheet shows, so new padding or another font makes it due.
- **The sample sentence is no edit, and any other words are one.** What Prism3 wrote is kept on the example (`setSays`), so the component's own word typed back counts as somebody's too.
- **A part somebody switches on or off is their edit** in Optional parts and Right to left (#7246, Q5 A; `recordSwitches`). One Prism3 set is compared with what it set. Any other follows its component's default, which an update can change, so it is compared
  with the default as it is.
- **Trap: a layer made for the length of a draw is left on the page when the plugin is closed.** The draw waits about a hundred times. So the spare layer is made, read and removed in one stretch with no wait in it, and a test looks at the page at every wait.
- **Trap: a field that shows no value still has the property for it.** On a right-to-left example it said the English default, which read as an edit as soon as the component's words changed. The offline set had no text
  properties, so no test had seen it. It has them now (`plan-set.ts`), and `unseen` passes over a text with no layer on the copy.
- **Trap: a font can set tighter as it gets bigger** (Inter does). The picture tool first measured at 100 px and scaled down, and one title wrapped. It measures at the real size.
- **No Arabic count.** No component with a right-to-left set is one whose words set its width.
- **Not measured:** how long it takes in real Figma.
