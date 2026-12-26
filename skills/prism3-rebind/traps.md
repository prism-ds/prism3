# prism3-rebind — the traps

Part of the `prism3-rebind` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 4. Plugin-API traps

| Trap | What happens | Do instead |
|---|---|---|
| `swapComponent()` keeps the old instance's overrides | A style or variable the legacy instance had overridden on an inner layer survives the swap. The new Prism3 instance still points at the legacy library inside, and an audit that skips instance internals never sees it | After swapping, check inside the instance for remote styles and variables; `resetOverrides()` where the design didn't rely on them (re-apply the instance's own visibility) |
| A bound paint keeps its placeholder color | `setBoundVariableForPaint` returns a paint with the placeholder's color, and an export can render it: black text over a correct binding | Build the paint from `resolveForConsumer(node).value` |
| Mixed-run text keeps stale node-level bindings | After every run is restyled and refilled, the node's own `boundVariables` still lists the legacy fill and font aliases | Set the whole node's fills and text style first, then the runs |
| A legacy grid style counts as a rogue binding | `gridStyleId` points at the legacy library | Apply the Prism3 grid style for the frame's breakpoint (named by the breakpoint: `sm`, `md`, …). Only if the design's grid differs from it, unlink with `setGridStyleIdAsync('')`, write back identical `layoutGrids`, and log the difference as a gap |
| Already-bound paints slip past a value table | A pass that classifies raw paints by color skips paints that already carry a binding, including ones bound to the **legacy** library | Treat "bound to a remote variable" exactly like raw (on the library path, "remote and not one of Prism3's keys", section 8) |
| An uninstalled font hangs the load | `loadFontAsync` on an unlisted font can take most of the call budget to fail | Never load an unlisted font. A text node that uses one can still take a Prism3 text style: load only the style's font and call `setTextStyleIdAsync`. Only character edits need the missing font |
| `node.textStyleId = …` throws | With `"documentAccess": "dynamic-page"` in the manifest, `textStyleId` is read-only; the typings say to use `setTextStyleIdAsync`. `fillStyleId` is read-only the same way | `await node.setTextStyleIdAsync(id)`, and `await node.setFillStyleIdAsync(id)` for a fill style. To clear a fill style, `setFillStyleIdAsync('')` |
| A cloned variant lands on the page, not in its set | `clone()` parents the copy under `figma.currentPage`, so a member you copy to make a new variant sits outside the component set | `set.appendChild(copy)` straight after the clone, before anything else. Add the set's members and rename its axes first, and wire its prototype reactions last: a Change to reaction is refused unless its destination is a variant of the same set |
| The agent link stalls behind a backgrounded window | A command sent through the plugin's agent link waits while the Figma window is in the background, and a run that times out there may still finish. Every entry already in the inbox when the owner switches the link on is answered `stale`, not run | Ask the owner to keep the Figma window in front during a pass. When a command stalls, read the mailbox first: the plugin's `link` state, its `claimed` list and the command's `result:<id>`. Resend each command answered `stale` after the switch-on. Write each script so a second run checks for what the first one already built |
| A FILL instance of a hugging component doesn't stretch its parts | Placed to fill a column, the field's label stretches but its input box keeps its minimum width | Override the nested part to FILL on the instance (legal, still attached), and file it |
| `createAutoLayout` isn't part of the plugin API | It isn't in the plugin typings, so a script written against it fails at its first call | `createFrame()`, then set the layout mode and auto sizing |
| Mixed values are Symbols | A mixed `cornerRadius` or `strokeWeight` throws inside a template string | Guard for a Symbol before formatting |
| Stale references after a placement | Reading a node after its parent was replaced, or looping into the nested parts of a component you have placed | Collect labels before placing; skip nodes inside instances; check `.removed` before each use |
| A new library import never settles | `importComponentByKeyAsync`, `importComponentSetByKeyAsync` or `importStyleByKeyAsync` neither resolves nor rejects for minutes, and in a serial loop every later import waits behind it | Start every import at once, each raced against its own timeout. Run a long one as a background promise kept on `globalThis` and poll it. After about 60 seconds, reload the plugin UI; if it still hangs, ask the owner to drag one instance into the file. While imports stall, take mains, styles and variables from instances already in the file (`getMainComponentAsync`, `getStyleByIdAsync`, bound-variable ids), and keep a variable only if its collection is the library's: a legacy library can share the same name prefix. This applies only to a file that consumes Prism3 as a library: in a file that holds Prism3 locally, never import (section 8) |
| An existing instance hands you the library's twin | In a file that holds Prism3 locally and also has Prism3's library enabled, an instance someone dragged from the Assets panel or pasted from another file points at the library's main, and its bindings at the library's variables. `getMainComponentAsync()` and `getVariableByIdAsync()` return those remote twins, and everything you place from them points at the library too | Before reusing a main or a variable reached through an instance, read its `remote`. If it is `true` and a local twin of the same name exists, reject it and use the local one, because local always wins. Log the instance as a finding (section 7) |
| Library objects don't last | An imported set, style or variable that nothing uses is gone a few calls later, and so is a main taken with `getMainComponentAsync()` from an instance already in the file | Place an instance of each main you will reuse in a parking frame at once, imported or reached through an instance, and reach the main through `getMainComponentAsync()`. Re-import styles and variables right before use. Remove the parking frame when the pass is done |
| A timed-out call keeps running | The plugin finishes its work after the bridge has reported a timeout, and leaves orphan nodes | After a timeout, find and remove orphans before rerunning. Give each slow step its own timeout race |
| A photo is a stack of image fills | Copying only the first IMAGE paint shows the wrong colorway, and copying the whole fills array brings along any gradient someone laid over the photo to fake a fade or fix contrast | Copy every IMAGE paint, in order. Bind any solid under-layer to a Prism3 role, and leave a hand-set gradient out. If the design needed it, propose a veil or a component option |
| A FILL child collapses inside a hugging slot | A card whose inner frame fills vertically keeps the height of the card it replaced | Build components that go into slots to hug on both axes, with `minHeight` for a fixed look; test them inside the slot component |
| `resetOverrides()` renames a nested slot | The slot takes its main's name, and lookups by name break | Rename it back, or look slots up by their property reference |
| Setting a property to its current value records no override | The value doesn't survive a later update to the main component | Set the other value, then set it back; confirm it in the parent's overrides |
| There is no single-field override reset | `resetOverrides()` clears every override on the instance, including slot swaps and their content, so it can't remove one stale override | Leave an override that equals the main's current value: it is inert. Report it rather than rebuilding the instance to clear it |
| Changing a frame's layout direction keeps its sizing | A frame switched from horizontal to vertical stays FIXED in height and clips its new rows; a child's `layoutGrow=1` now means fill *height*, so fields collapse to 1px | After changing `layoutMode`, set the frame's sizing to HUG and reset each child's `layoutGrow` and sizing |
| FILL text inside a wrapping row collapses | A text set to FILL inside a `layoutWrap='WRAP'` row shrinks to about 2px wide | Give the text a fixed width equal to the row's |
| A pending import blocks other calls | While a library import is pending, remote text-style calls and later plugin calls queue behind it; calls that timed out resume later and add their nodes a second time | Reload the plugin UI, wait, then dedupe by layer name keeping the first. Don't start a write while any import is pending |
| `exportAsync` hangs while another call is stuck | Exporting placeholder images (marks, buttons) never resolves | Export each image once, one at a time, with nothing else queued, and reuse its image hash everywhere |
| A collapsed component exposes no slot | A collapsed disclosure has no content slot node, so its content can't be placed until it is expanded | Author the expanded state separately, and report it |
| A text property may not drive a nested kind's label | Setting an item's `label` leaves a nested part's own label showing its default | After setting properties, read the visible text back; set the nested instance's property where needed |
| A placed component's slot already holds sample content | A tab bar, a list or a dialog body arrives with its own placeholder items (three sample tabs, three list rows, a placeholder text), and appended items land after them | Append the design's items first, then remove the samples, then set which item is selected (the first sample was the selected one), and screenshot. Appending first keeps a slot that requires a child from ever being empty |
| Editing a slot leaves stale handles | After removing or appending a slot's children, handles fetched earlier inside the same instance point at removed sublayers, and a `findOne` or a walk over that instance throws "node does not exist" | Look up the instance's other parts (a footer's action group) before editing its slots, then check `.removed` before each use, as for stale references after a placement. Guard audit walks over the instance with try/catch as well |
| A plugin restart wipes `globalThis` | A UI reload keeps the helpers you defined, but closing and reopening the plugin clears them, so the next call fails with "not defined" mid-pass | Keep the helpers in one bootstrap script you can resend, and start each call by checking that a helper exists |
| Links inside a long paragraph overflow | Built as text pieces and `link` instances in a wrapping row, a long piece of text doesn't wrap, and the paragraph runs off the frame | Use one text node in the body style, and give each link's character range the matching `*-link` text style (the engine emits one per body style) |
| A large result doesn't fit through the bridge's reply | Returning a snapshot of hundreds of instances can run to megabytes, far beyond what an agent should read | Keep the data on `globalThis` and return it in one call; if your harness writes an oversized result to a file, process that file with a script instead of reading it |
| Hover doesn't play | A hover reaction plays only in Present mode, from a top-level frame. On the canvas it never plays | Check hover in Present mode, starting from the top-level frame that holds the component. Don't rebuild a reaction because the canvas shows no hover |
| Sticky isn't settable | The plugin can't make a layer Sticky: the pinned typings have no property for it. Fixed is settable, through the parent frame's `numberOfFixedChildren`. | An owner step in the UI: Prototype, then Sticky |
| A created node that is never appended stays on the current page | `createFrame()` and `createText()` land on whatever page is current; a helper that builds a node and uses it only sometimes, or a call that fails halfway, leaves orphans, sometimes on a page you were told not to touch | Append each node to its parent in the same step. After a pass, sweep the root of every page for nodes created in this session, check each one's contents, and remove only your own |
| Screenshots render the active file only | A second connected file can't be screenshotted | Read its geometry back through the bridge, in that file |
| A node's screenshot has no background | It renders on transparency, which is useless for contrast | Screenshot the container and crop |

## 5. Mapping traps

- **Stacked paints: classify the composite.** A fill style made of a gray under translucent black overlays
  renders much darker than its first paint. First-paint logic sends it to a lighter role than the design
  shows.
- **One color, many roles.** A single near-black serves text, icons, button fills, selection underlines and
  control strokes. Classify by context (node type, ancestors, decoration, whether it sits inside an input),
  not by color alone.
- **A legacy variable whose value no table row covers** (often on hidden layers, such as icon slots inside
  fields). Only the binding audit finds these; screenshots never will.
- **Legacy names can look like Prism3's.** A legacy collection may reuse a similar root prefix. Tell them
  apart by `remote: true`, never by name. When Prism3 is itself a library, both are remote: tell them
  apart by key against the whole library (section 8).
- **Hand-drawn icons.** A "+" made of two thin rectangles, or a close glyph made of two vectors, is an icon.
  Look for small groups of rects or lines as well as vectors and instances.
- **Contrast is measured on the real ground.** Status text on a tinted card or photo background is measured
  against that ground, not white. A design value that barely passes on it (around 4.5:1 at small sizes)
  is a value question for the owner, not a binding question.
- **Over photography, measure the ring.** Sample a 2–8px ring of photo around the text box, not the whole
  image. Report the mean, the brightest 5% and the brightest pixel, and give the brightest-5% figure as
  the ratio.
- **A link over photography rebinds to `inverse.text.primary` and keeps its underline.** Prism3 has no
  on-media link color, and `inverse.text.link.default` is measured on the inverse grounds, not on a
  photo. Bind the link text to `inverse.text.primary`, keep (or add) the underline as the link cue, and
  set a media veil (`veil.*`) behind it when the photo is busy. Measure the ring in each mode:
  `inverse.text.primary` flips in dark mode and the veil does not. A brand that wants a brighter inverse
  link pins it in the Links section of Theme › Color › Interactive; that is a brand item, not a Prism3 gap.
- **Check `textDecoration` before choosing which text layer carries a value.** A price stack can hold a
  struck-through layer next to the current one.
