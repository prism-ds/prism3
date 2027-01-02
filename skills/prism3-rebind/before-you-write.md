# prism3-rebind — before the first write

Part of the `prism3-rebind` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 2. Before the first write

1. **Mapping pass, read-only.** Walk every visible paint, stroke, text run, gap, padding, radius, effect,
   opacity, fixed control or icon size, and instance in scope, along with what each is bound to. Map every
   distinct value to a Prism3 role once, in
   one shared table (against library keys on the section 8 path), with a confidence: exact, close (give the ΔE or the px), judgment, or gap. Every
   judgment row becomes an owner question **before** any write. Rows are referenced by ID from each
   screen, so a value is decided once. A px value between two tokens follows the snap rule below.
2. **Fonts.** Call `figma.listAvailableFontsAsync()` in the runtime that will write, and check every family
   and style in scope against it. Figma refuses to edit a text node's characters unless all its fonts load,
   and refuses to place a component whose text uses an unloaded font. A cloud runtime may lack fonts a
   designer's desktop has, so check before planning anything else. A screen in Arabic needs the brand's Arabic font
   too. A runtime that lacks a brand font
   fails `loadFontAsync` for it, so do the text writes in a runtime that has the fonts (the
   designer's desktop), not one that doesn't.
3. **Dependents.** For every node you will write to, ask what renders it elsewhere. A component node (a
   main component) can have instances on a page you were told not to touch: `getInstancesAsync()` on each target. If a
   protected page is instances of your targets, editing the targets edits the protected page. Rebuild
   detached copies instead, and park the untouched mains in a hidden, locked frame. Moving a main, or
   hiding its ancestor, doesn't change its instances.
4. **Fingerprint what must not change, visible content only, per node.** Hash structure, size, position,
   visibility, paints and their bindings, and text runs, for each visible node, keyed by node ID. Skip hidden
   subtrees: Figma re-runs layout on hidden layers, which moves them without anything visible changing, and
   a whole-screen hash then flags a change no one can see. Keep the per-node table as well as a total, so a
   mismatch names the node. Fingerprint before the first write and recheck after every structural step and
   at the end.
5. **Check the settings before calling anything a gap.** Several apparent gaps are brand settings
   (`packages/engine/levers.ts`). Examples: `buttonMinWidthMultiplier` (a narrow action row overflows),
   `buttonLabelWeight` (label weight), `radiusScale` and `controlShape` (corner radius). A setting is a brand
   change, not component work.
6. **Components the file has never used.** List every library component the pass will place that the
   file has no instance of yet, and get each one's key before the first screen. The plugin can't list a
   library's components from the consuming file (section 8, step 2), and a design-system search given no
   library file key may search only the open file. If a token or key lookup is refused, stop and ask;
   never route around the refusal.
7. **Publish state, per component.** Read each component's `getPublishStatusAsync()` in the library file.
   "Every published update accepted" in the consuming file is compatible with edits in the library that
   were never published (section 8, step 7).
8. **Geometry before building.** Compute what each decision implies before you build it: a placeholder
   ratio at a card's width gives the card's height. Where two decisions conflict, settle it with a
   measurement check here, not on the canvas.
9. **Grid columns per breakpoint.** Check each grid's column count at every breakpoint against the
   options the component offers. A mobile grid isn't always one column.
10. **Scope by page.** Check every screen in scope sits on the page in scope. An overlay state can sit
    over a view from a different page; that is a scope question for the owner.
11. **Slot sizing.** For a slot component, read its own sizing (horizontal and vertical), not only its
    width. A fixed-height row clips a taller card.
12. **Structure with pixels.** Pair every structural read with a screenshot before calling content
    missing. A depth-limited dump hides deep content.
13. **Steps only the owner can do.** The session can be refused some steps even after approval in
    chat; edits to a shared library are a common one. Tell the owner at the start which steps they will
    do themselves, and re-read the current state before asking.
14. **Inventory a large source page by structure.** Group every frame by step × state × breakpoint before
    choosing anything. Row labels can sit at the vertical middle of their row, so assign each frame to the
    nearest label center; "nearest label above" shifts every row by one. Screenshots may live in their own
    section with their own labels; mark the steps that exist only as screenshots or only as frames. Read
    each frame's content bounds, not its size: a frame can clip its own content. Name each frame's state
    from the texts unique to it within its row.
15. **Key screens.** List the distinct patterns, then pick the fewest frames that cover each pattern once
    per breakpoint. Build the one that defines the shared shell first.
16. **Keys without the library file.** Instances already placed in the consuming file (a stickersheet, an
    earlier rebuild) give each main's key and variant axes through `getMainComponentAsync()`. That finds
    only what something instances; anything else still needs a key or a dragged-in instance. In a file
    that holds Prism3 locally, take the local main instead (section 8).
17. **A source in another typeface.** Map text by role and size, not by font family, and read the
    library's own type guidance (an overview page, if it has one) before deciding the headings.
18. **Keep the source copy exactly,** typos and odd spacing included, and list them as an owner question.
    Fixing them in the build is a copy decision, not a technical one.
19. **Plugin widgets inside a design frame** (a research-tool card, a third-party embed) are designer
    artifacts. Leave them out of the inventory and the build, and report them.
20. **A flow section is not a source.** A section that walks through a flow for UX review, apart from the
    design screens (often named "Flow"), is a UX reference. A source page laid out as one section per flow is
    the design screens, and stays a source. Take the screens from the design screens, and where the two differ, the design screens win.
    Don't clone or rebuild from the flow section. List each state that exists only there as "only in the
    flow, not rebuilt".

### Read with the named commands

When Prism3 is open in the file with its agent link on, these read any layer and write nothing. A released plugin has no
`run-code`, so there they are how you read the file through the link.

| To learn | Command |
|---|---|
| What the file is: its brand and modes, its collections, the sets due an update, and what is read-only | `context`, first |
| A layer's properties, bindings by variable name, text style, layout and text | `inspect` (`ids`, and `depth` up to 3) |
| Every set's and component's key, its variants, and whether it was ever published | `component-keys`, run in the file that holds the components |
| Every color, font, radius and padding the file uses, with counts | `scan-facts`: `start`, then `batch` until `next` says `slice`, then each `slice` |
| How a layer looks | `snapshot`, in the file that is open |

`inspect` and `audit-frames` say `truncated: true` when they stopped early: ask again for fewer layers.

### A value between two tokens: ask once, then snap or keep

A design value can sit between two tokens: a 14px gap on a scale with 12 and 16, a 6px radius between 4
and 8. Search every FLOAT variable first, aliases resolved; a value that matches one is bound to it and
is not a question. This rule covers px values (spacing, padding, gap, radius, size, stroke width).
Colors go through the mapping pass, by role and ΔE.

- **Ask once, at the start of a rebind.** Before the first write, ask the person running the rebind:
  should a value that sits between two tokens snap to the nearest token, or stay exactly as designed?
  Their answer sets the default for the whole run, so don't ask again per value or per screen.
- **With no answer, decide by the delta** to the nearest token. The threshold is 4px, the starting
  default.
  - **4px or less:** snap to the nearest token (a tie goes to the larger), bind it, and list it as a
    shift.
  - **More than 4px:** keep the raw value, flag it, and propose it as a token. Never add a token to the
    library yourself.
- **Report every shift with its before and after values:** the node, the property, the design value,
  and the token with its value (`14 → space/200`, 16px). A shift missing from the report is a change no
  one approved.
- **Raw means raw.** A value that isn't bound to a Prism3 variable is never left bound to another
  library's variable or style. Unbind it and write the value back as a plain number. The rogue-binding
  audit counts one still bound as rogue (section 7).

### Read the component manifest before searching the library

In a file whose Prism3 components the Prism3 plugin built, the plugin keeps a list of them in the file: each
component set, its properties with their allowed values and defaults, the id to place it by and, once the
set is published, its component key. Set up file, Build and Update file write it; nothing is drawn on
the canvas. Read it with `figma.root.getSharedPluginData('prism3', 'componentManifest')`
before you search the file's whole library listing: one call answers what a search of every component would.

- **The shape.** JSON: `{ v: 1, engine, sets: [{ def, name, id, key, properties }] }`. `def` is the Prism3
  component id and `id` the set's node id. `key` is the published component set's key, read when the plugin last
  wrote the record, or `null` while the set is not published. Each property has a `name`, as the properties panel shows
  it, and a `type`. A `"VARIANT"` lists its `values` and its `default`, the one its `defaultVariant` gives.
- **Placing a set.** `figma.getNodeByIdAsync(id)` gives the set: place its `defaultVariant`, or the variant
  whose name is the coordinate you need (`size=small, state=rest`). A non-variant property's key in
  `componentPropertyDefinitions` is its `name` followed by `#` and an id, so match on the name before the `#`.
- **No manifest, or an empty one.** An empty string means the plugin has written none here: ask the owner to
  run Update file, or read the sets as section 8, step 2 describes. An empty `sets` list means the file holds no
  Prism3 component set: if Prism3 should be local here, tell the owner its sets are missing.
- **When it is wrong.** A set missing from it was not built or updated since the plugin began writing
  one. An `id` that is no longer a `"COMPONENT_SET"` was deleted or replaced by hand: find the set by its name, and report it.
- **What it leaves out.** Component sets only: the icons and the spinner are built as standalone components,
  so they are not in it.
- **In a file that consumes Prism3 as a published library** (section 8), read the manifest in the library
  file, read-only, or take the owner's Export manifest copy. Import by each entry's `key`; its node `id` means
  nothing in another file. A `null` key can't be imported: ask the owner to publish the set, then to run
  Update file in the library file so the record picks up its key.
- **Keys and file names stay private.** The manifest holds the file's own node ids and its sets' component
  keys. Never copy it, its ids, a component key, a file key or a file's name into the shared repository, an
  issue or an example. A copy downloaded with the plugin's
  Export manifest stays in the brand's private material.
