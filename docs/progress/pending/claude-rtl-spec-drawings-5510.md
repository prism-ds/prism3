## (2026-12-28) — A component's sheet draws both directions side by side (#5510, PR 10, drawings)

**What it does.** Where a file has a component's right-to-left set, the "Right to left" section on its sheet now opens with a drawing: the same variant left to right and right to left. A line in the measurements' color marks where typing goes on (Q-RC19 A): the left end of Arabic, the right end of digits. A component with no such set keeps its tables only. Selecting `rtl/text-field` draws Text field's own sheet, as the approved page has it.

**The file decides, not the brand's list.** The main thread looks for a set of that name Prism3 built: on the component's page, then on the others. It looks only when the brand has a right-to-left script, so any other file isn't searched and its sheet is the same to the byte.

**Everything is set on the copies.** The icon switches, the sample Arabic and the script's mode are all set on the drawn copies. The components aren't touched, so `EXECUTOR_REVISION` stays.

**The line follows the words that are there.** A set somebody reworded into English gets its line at the right end. A digit is no letter, so a number alone goes to the right, Arabic digits included. Where the end can't be told (several lines, or a wide box Figma gives no bounds for), there is no line, the caption doesn't mention one, and the result counts it.

**Trap: a copy doesn't inherit its set's mode.** The executor leaves the Arabic mode on the set, so a copy placed on a sheet falls back to the Latin font. The mode is set on each right-to-left copy.

**Trap: default words.** Select has no text cursor, so it was first drawn at rest, with an English placeholder on its Arabic side. Every component is drawn filled where it can be.

**Trap: a name isn't enough, on either side.** The set somebody selects is checked too: one Prism3 didn't build here, or one from a library, gets a sheet of its own and never this file's Text field. The first review found that. The result says "It covers both directions." only when the sheet shows both.

**#6791** is closed here: Pagination item's two arrows are typed as "Flips".

**`both-ways.ts`** builds a component in both directions with the plugin's own executor and copies it into the docs stand-in. The test and the pictures share it, so the pictures now show nested labels and icons.

**Not checked:** Figma itself, and the sample Arabic by a reader of it.
