# prism3-rebind — running a screen

Part of the `prism3-rebind` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 3. Running a screen

- **One representative screen per pattern.** Rebinding every similar screen proves nothing more. The goal
  is to show that Prism3 bindings and component swaps work, and to find the gaps.
- **Fill each breakpoint from its own source.** Cloning the desktop build to start the mobile one carries the
  desktop's content; the mobile source can show different items. Re-read the mobile source after cloning,
  and run the text check per breakpoint.
- **Do one screen first and compare it with the original** before running the rest. Fix the runner, then
  rerun that screen from a fresh copy. Never patch a half-built one.
- **Each run starts from a fresh copy, in one call:** delete the previous copy, clone or instance the parked
  original, rebuild. A failed run is then repaired by running it again.
- **Set the frame's modes** (`setExplicitVariableModeForCollection`; no named command does it, so without a script the
  owner sets them in the frame's variable modes). Read each collection's modes; never assume them.
  - `color` is the appearance: `light`, `dark`, `hc-light` or `hc-dark`. Effect styles don't follow it: a dark frame takes
    `shadow-dark/*`, and a high-contrast dark one `shadow-hc-dark/*`.
  - `brand` exists only in a file with more than one brand, with a mode for each. A mode added to the brand (a campaign, a
    sub-brand) is a brand here, so set `brand` for whose screen it is and `color` for its appearance.
  - `script` exists only when the brand has Arabic type. An Arabic screen gets its `arabic` mode, and keeps the same text
    styles: the mode changes the font, size and line height.
- **Right-to-left screens take the right-to-left set** where the brand has one: `rtl/text-field` in place of `text-field`.
  A brand lists the ones it needs (`rtlComponents`, in `prism3-theme`) and the plugin builds them. For any other
  component, place the standard one, attached, and log its direction as a gap. Never flip, detach or redraw it.
- **Set breakpoint modes too.** A mobile frame gets the `type-sets` collection's `mobile` mode
  and the `layout` collection's mode for its width. Layout
  modes are named by the brand's breakpoints, so the smallest is `sm` in most brands and `xs` in a
  brand that defines one. That's what makes a fluid title
  style render at its mobile size. A breakpoint is a mode, not a choice of text style.
- **Order the placements:** first the components (fields, rows, buttons, icon buttons, veils, tags), then
  detach whatever legacy instances remain, then rebind everything raw. Handle composite controls (a chip with
  its own close glyph) before generic glyph detection, so a part isn't taken for a whole.
- **Gather all of a legacy component's visible text** before replacing it. A "button with a value" has two
  text layers, and `findOne` returns only the first.
- **Instrument every run:** a phase timer, a soft deadline a few seconds before the bridge's limit that
  throws with the phase name, and a catch that returns the timings. Catch with `String(e)`: some failures
  aren't Error objects. After any timeout, inspect the file's state before rerunning; the stall may have
  happened before anything was written, or the bridge connection may have dropped.
- **Read a run's result yourself.** After a run the owner started from the panel, or when they mention
  History or a result, run `activity` instead of asking them to paste it. It returns what the Updates drawer's
  **History** tab shows for this session: each run's verdict, lines and causes (why, what stays, what to do), Update file's steps, and what is
  running now with its phase.
- **Log per screen:** what was placed, every shift (value before → token and value after), every override, every gray or color snapped
  to a role (for owner review), and everything left unbound. The left list is a to-do list with expected false
  positives (paints the run itself has bound).
- **Screenshot after every component swap and compare with the original.** Some faults never show in the
  node tree. A hugging inner frame that doesn't stretch, a 36px tap target overflowing a fixed-width row, and
  a dropped label are all visible only in pixels.

### Write with the named commands

When Prism3 is open in the file with its agent link on, use its named commands for these steps, not `run-code` or a
script of your own. Each takes a `version` title and saves that named version before its first write, changes only the
layers you list, and refuses FINAL pages, locked layers and `Original · …` copies.

| Step | Command |
|---|---|
| Set a variant, a boolean, a text property or a nested swap | `set-properties` |
| Swap an instance to another component | `swap-instances` |
| Attach a text style whose font, weight and size match | `restyle-text` |
| Put an instance back to its component's name, or name a layer | `rename-layers` |
| Bind the gap and padding of an auto layout, or set FILL, HUG or FIXED | `set-layout` |
| Add, update or remove an annotation | `annotate` |
| Change text outside an instance | `set-text` |

- **Prism3's own sets are not layers to edit.** To bring them up to date, send `update-file`: a check first, then a confirm
  with its `previewHash` once the owner has seen what the check lists.
- **The last four preview first.** Send one without `confirm`, read `planned` and `refused` in the result, then send the
  same args with `confirm: true` and the preview's `previewHash`. A refused confirm wrote nothing: preview again.
- **`set-layout` takes a variable's full name**, never a number: the brand's root, then the step, such as
  `prism/space/200` for 16px (step 100 is 8px). `inspect` a Prism3 layer to see the root. It finds only variables in this
  file, so it can't bind a published library's (section 8). It refuses an instance: put the spacing on the layout around it.
- **Never rename a variant with `rename-layers`.** A variant's name holds its property values, so a new name can break its set.
- **`set-text` refuses text that mixes styles,** and text inside an instance: use `set-properties` there.
- **`annotate` adds a plain note.** It sets no category, so ask the owner or a designer to sort new notes into theirs.
- **A write no command covers** (building a component, rebuilding a screen, deleting a layer) still needs a script. Follow
  the traps in section 4.

### Swapping in place

- **Measure the original first.** Store its measurements before inserting anything, then hide it, build,
  and compare against what you stored. Never build beside the original inside a horizontal auto layout
  parent: both get squeezed, and they agree with each other while both are wrong.
- **Check each swapped node before removing the original.** Compare at every depth: variant and boolean
  properties, text, image hash and visibility. Position and size (x, y, width, height) match within
  2px, and so does the container's height. Remove the original only when every check passes; otherwise
  revert.
- **When exactly one node fails,** ask the owner about that node, with its neighbors' values beside it.
  After the decision, re-run the check and confirm it is the only difference.
- **Copying overrides between instances of one set:** walk the children by index. Swap the main
  component where its key differs, then `setProperties` for the changed properties that aren't instance
  swaps. Copy visibility, the characters (after loading the fonts) and the whole fills array.
- **Order the cards of a GRID auto layout by absolute position,** y then x, never by child order.
- **Fit-test a library component at its new width** before swapping it in.
- **A name the original places outside its card is still the card's.** Before calling a sparse card's
  text missing, check the same card at the other breakpoint.

### Spacing

- **Spacing goes on the layout, never on a library instance.** Set it as the gap or padding of the parent
  frame's auto layout, bound to a `space.*` variable.
- **The default rule, until the owner sets another:** for each row role, per breakpoint, take the value
  most frames use and give it to every frame. Bind it to the space step it matches; a value between two
  steps follows the snap rule (section 2). Remove spacers of 150px or more, and give that row the role's majority value. If a
  spacer is the only value a role has, borrow the other breakpoint's value and flag it. A value already
  bound in an earlier, decided step isn't unified again.
- **Spacers take two forms:** large padding, and fixed-height frames with no children and no fill. Scan
  for both.
- **After any spacing change, refit absolutely positioned overlays** to their anchor, and read back
  their y and height.
- **After removing a spacer, screenshot the bottom of the frame** before changing a band. If the space
  below is gone, that is an owner question.
- **An owner's value can be off the token scale.** Search every FLOAT variable first, aliases resolved.
  If none matches, the snap rule decides (section 2): the person's answer at the start of the run, or
  the 4px threshold without one. A value kept raw is flagged and proposed as a token, and never left
  bound to the legacy library.

### Building a local component: a variant only when layout or structure changes

Where Prism3 has no component and you build a local one (section 1), give it a **variant only when its
layout or structure changes** (#3383, owner decision Q3 A). Variant counts multiply, so one needless axis
doubles the set: in one rebuild, an order row came out at 23 variants where this rule gives 6, and a bag
line item at 32 where it gives 4. Before you combine the frames into a set, sort what differs:

| What differs | Use |
|---|---|
| Layout or structure: stacked versus side by side, a part replaced | A variant |
| One part shown or hidden | A boolean property on that layer |
| Text content | A text property |
| A choice inside a nested component | The nested instance, exposed (its own properties surface on the parent) |
| Width only | No variant. The component fills its container; the parent, or the spacing inside it, sets the width |
| Color only, for a state or a status | A variant: an override would break the no-overrides rule |

Never name a variant for a viewport or a width (`desktop`/`mobile`, `wide`/`narrow`): the parent controls
the width. Where the layout really changes between breakpoints, the variant names the layout
(`stacked`/`inline`), and the parent picks the variant. Where the narrow variant is the wide one at a smaller
width, build one variant and let each breakpoint's container set the width. Count the variants before you combine them, and record the count, with each
axis and its reason, in the log.
