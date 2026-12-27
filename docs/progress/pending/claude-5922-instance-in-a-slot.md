## (2026-12-24) — A component someone placed in another's slot keeps its labels through an update (#5922)

**What changed.** Some updates move a component's rows into a slot, and carry each placed instance's labels across. A Checkbox group placed in another component's slot was left out, came back with the default labels, and the result said ✓. It is carried now. Banner's body text had the same fault, and the same fix.

**Why it was left out.** Any instance above one was taken to own it, and an owned instance must be left alone: its holder's own update moves it, and a fill would cut it loose. A slot breaks that. What somebody puts in one belongs to them.

**Not everything in a slot is somebody's.** A slot's default items belong to the component that holds the slot. Figma names a layer of an instance `I<instance>;<layer in the main>`, so an item found in a holder's main is a default. `size-usage.ts` reads ids the same way, but counts every item in a slot as a choice, which is the safe side for counting and the wrong one for writing.

**The result names what it left.** The check already said an instance "follows the component that holds it"; the result said nothing. It names three and counts the rest. DRAFT wording.

**Not proven.** Real Figma: whether a slot inside an instance that sits in another instance's slot can be filled. If Figma refuses, the labels stay saved and are named (#5892), and are not lost.
